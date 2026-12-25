## What this system does in one sentence

`hermes-agent` is a command-line AI agent: it accepts one user message per turn, runs a tool-calling loop against a model provider, writes the transcript to a SQLite session store, optionally mirrors the completed turn into an external memory provider, and returns the final response to the surface that submitted it.

## A walk through one example

The example traces one interactive chat turn: you type a message into the Hermes CLI and press Enter. The listed entry points include `cli.py` and `hermes_cli/main.py`, but their source is not in the supplied evidence, so this page does not describe how they reach the chat loop. The trace starts at CLIChatTurnMixin.chat in `hermes_cli/cli_chat_turn_mixin.py`. That module's docstring says the mixin is "bound onto `HermesCLI` via the MRO".

### Admitting and staging the input in the CLI

`chat(message, images, voice_input)` first calls `set_secret_capture_callback` and resets _last_turn_interrupted to False. Several guards follow, and each one ends the turn early:

- When `_ensure_runtime_credentials()` fails, `chat` returns `None`.
- When the resolved `turn_route["signature"]` differs from _active_agent_route_signature, the current agent is retired through `_retire_agent`. Execution then continues.
- When `_init_agent(...)` fails, or `self.agent` is still `None`, `chat` returns `None`.

On the normal path, `chat` synchronizes the fallback chain (`_sync_fallback_chain_with_config`) and routes attached images (`_chat_route_images`). It then expands `@file:`/`@diff`/`@folder:` references through `_chat_expand_context_references`. If that expansion is refused, `chat` returns the refusal text and does not run a turn. It then strips lone surrogates with `_sanitize_surrogates`.

`_chat_stage_user_message` takes the agent's `_session_persist_lock`. Under that lock it clears the previous turn's persist overrides, stores a timestamped user dict as `agent._pending_cli_user_message`, and appends that dict to `conversation_history`.

`chat` then starts a daemon thread whose target is `_chat_run_agent`. The calling thread runs `_chat_monitor_agent_thread`, which polls `_interrupt_queue` every 0.1 s while the agent thread is alive. When a non-empty message arrives and no clarify prompt is active, the monitor calls `self.agent.interrupt(interrupt_msg)`. If an exception escapes this block, `chat` prints an error and returns `None`. The `finally` clause of that block always calls `_chat_release_turn_audio`.

### Handing the message to the agent

`_chat_run_agent` binds thread-local callbacks for sudo, approval, secret capture and vault prompts. It then builds `agent_message`, prepending the voice prefix and one-shot notes such as `_pending_model_switch_note` where they apply. It calls:

`self.agent.run_conversation(user_message=agent_message, conversation_history=self.conversation_history[:-1], stream_callback=..., task_id=self.session_id, persist_user_message=..., moa_config=...)`

If that call raises, the exception is logged and `turn.result` is replaced with a synthesized failed result dict (`"failed": True`, `"completed": False`). The `finally` clause resets every callback to `None`.

### Turn admission in TurnFacadeMixin.run_conversation

`AIAgent` in `run_agent.py` inherits `TurnFacadeMixin`. Its `run_conversation` in `agent/turn_facade.py` wraps the actual loop:

1. It calls `cancel_background_review_for_live_turn(self)`, then `_review_queue.note_turn_started()` as the first statement of its `try`.
2. It calls `admit_durable_turn_lease(...)`. If `admission.early_result` is set, it calls `carry_unadmitted_user_message`, records `relay_outcome` as `"cancelled"` (interrupted) or `"timed_out"`, and returns that early result. In that case the loop never runs.
3. On the normal path, it acquires a relay conversation (SESSION_COORDINATOR.acquire_conversation) and starts a relay turn (`begin_turn`). It calls `start_task_run` only when relay_turn.relay_enabled is truthy. It then sets the conversation, affinity and accounting context variables.
4. It starts the lease (`lease.start()`), calls `agent.conversation_loop.run_conversation`, and stops the lease refresher in an inner `finally`.
5. It maps the result to `"cancelled"`, `"failed"` or `"success"`, calls finish_logical_calls and `finish_task_run`, and returns the result.

On a `BaseException`, the method maps `KeyboardInterrupt`/`InterruptedError`/`CancelledError` to `"cancelled"` and `TimeoutError` to `"timed_out"`. It finishes any open logical calls and task run with the error, then re-raises. The nested `finally` of this method ends the relay turn, releases the relay conversation, stops/joins/clears/releases the lease, resets the context tokens and calls `note_turn_finished()`. This cleanup is scoped to TurnFacadeMixin.run_conversation only. The source does not establish that other layers share it.

### The conversation loop

`run_conversation` in `agent/conversation_loop.py` runs `_run_conversation_turn` inside `native_turn_images(...)`. It calls `end_voice_turn_route` in a `finally`.

`_run_conversation_turn` first decodes any inline MoA preset and refreshes `.env` credentials. It then calls `build_turn_context`. If preflight compression raises `PreflightCompressionTimedOut`, the turn ends with `_preflight_timeout_result`, which returns a typed failure and does not persist the user row. When `agent.api_mode == "codex_app_server"`, the whole turn is handed to `_codex_app_server_turn`. That path falls back to the generic loop only when `activate_codex_app_server_fallback` succeeds. A scripted `prelude` is played next, and it can return a result or break the loop.

The `while` loop runs while iterations and budget remain, or while a grace call is pending. Each iteration goes through these phases in order:

- `begin_iteration` applies any pending redirect and then checks for exits. It breaks on an interrupt (`interrupted_by_user` / `interrupted_by_system(...)`), on `review_input_budget_exhausted`, or on `budget_exhausted`.
- `prepare_iteration` fires `step_callback`, drains a pending `/steer` into a standalone user row, injects budget notices, sanitizes tool-call arguments, neutralizes replay-echo ghosts, repairs role alternation and re-anchors `current_turn_user_idx`.
- `assemble_api_request` and `run_preflight_gate` run next. The preflight gate can return, break or continue. `announce_api_call` follows.
- `_run_api_retry_loop` calls `nous_rate_limit_guard`, `build_api_request`, `perform_api_call` and `check_api_response`. `InterruptedError` goes to `handle_api_interrupt`, and any other exception goes to `handle_api_error`.
- `apply_retry_restarts` consumes restart flags in a fixed priority order: redirect, interrupt, compression, rebuilt-for-fallback, length continuation, then no response. A redirect restart or a rebuilt restart that exceeds `max_retries` ends the turn. So does `all_retries_exhausted_no_response`.
- `normalize_model_response` runs next. The loop then calls `run_tool_round` when the assistant message has `tool_calls`, and `finish_text_response` otherwise. An exception at this stage goes to `handle_outer_loop_error`.

### The model call

`perform_api_call` in `agent/turn_api_call.py` uses `_should_stream` to choose between two paths. With streaming, it calls `agent._interruptible_streaming_api_call`. Without streaming, it calls `relay_llm.execute(..., agent._interruptible_api_call, ...)`. Both paths are wrapped in `run_llm_execution_middleware`.

`_model_request_active` is set and cleared under the redirect lock. If a redirect crossed the response, the response is discarded and the verdict is `"break"`. Depending on `clear_interrupt(preserve_redirect=True)`, either a redirected-message restart is armed or the turn is marked `interrupted`.

`handle_api_interrupt` keeps any partial streamed text as an interrupted assistant row, or a hidden placeholder for runaway repetition. It then calls `_persist_session`.

### Tool results and durability

`run_tool_round` in `agent/turn_tool_round.py` validates, expands, caps and deduplicates the tool calls, then appends the assistant row. It flushes to SQLite with `_flush_messages_to_session_db` before any tool runs. If that flush fails, the turn ends with `session_persistence_failed` and no tools execute.

After the flush, the function emits interim commentary and calls `_execute_tool_calls`. Two conditions end the turn after execution:

- `_incremental_persistence_failed`, which also produces `session_persistence_failed`.
- A guardrail halt decision, which produces `guardrail_halt` with a visible explanation.

Otherwise the function runs `compress_after_tool_results`, touches activity and returns `"continue"`.

Durable writes go through `SessionPersistenceMixin` in `agent/session_persistence.py`. `_flush_messages_to_session_db` collects unflushed rows. It skips ephemeral scaffolding and rows already stamped with `_DB_PERSISTED_MARKER`, then writes them in one append_messages_batch transaction. On failure, `_db_flush_failed` classifies the error and allows at most one retry. That retry either recreates a deleted session row (`"healed"`) or adopts a live compression tip (`"adopted"`). It also diverts rows to JSONL for replaced or corrupt state DBs. In every other case the flush fails closed.

### Finalization, memory sync and the result

After the loop, `finalize_turn` in `agent/turn_finalizer.py` resolves budget exhaustion through `_resolve_budget_fallback`. It turns a silent stop on a trailing `tool` row into `pending_tool_result` and computes `completed`.

It then runs guarded cleanup steps, each through `_guarded_cleanup`: `start_deferred_title_upgrade`, `save_trajectory`, `cleanup_task_resources`, and `_persist_step`. The last step drops scaffolding, recovers text from the stream, applies the output transform, closes the transcript tail, micro-compacts, and calls `_persist_session`. A failure in any step is recorded in `cleanup_errors`, and the response is still returned.

Next, `finalize_turn` fires the `post_llm_call` hook, assembles the `result` dict and drains any leftover steer into `result["pending_steer"]`. It then calls `_sync_external_memory_for_turn`. That method returns immediately for interrupted turns, and also when there is no memory manager, final response or original user message. Otherwise it calls `self._memory_manager.sync_all(...)`, and calls `queue_prefetch_all` only when `is_trivial_prompt(user_text)` is false. A background review can be spawned after that, and an `on_session_end` lifecycle hook is invoked.

**Naming conflict between prose and code.** MemoryProvider.on_session_end in `agent/memory_provider.py` is documented as firing "only at real session boundaries, never per-turn". `finalize_turn`, however, invokes a lifecycle hook also named `on_session_end` at the end of every turn, unless `_persist_disabled` is set. These are two different mechanisms. The `finalize_turn` comment states that the memory provider's `on_session_end()`/`shutdown_all()` are not called there. Treat the lifecycle hook as a per-turn event, which is what the code does.

Back in `conversation_loop.run_conversation`, `export_current_turn_boundary` stamps the turn boundary and `user_intervened` is set. Then `_close_durable_failed_turn` appends a Hermes-authored assistant boundary when a non-completed turn left `user` as the durable tail. Context-pressure failures are excluded from this.

### Delivery in the CLI

When the agent thread ends, `_chat_settle_turn` records `_last_turn_result` and flushes the stream. It sends the TTS end sentinel, adopts `turn.result["messages"]` as `conversation_history`, and follows a compression-rotated `session_id`.

`_chat_render_turn` handles the remaining cases:

- **Muted notification turn:** it only re-queues pending input and returns `None`.
- **Failed or partial turn with an empty response:** it renders `chat_error_response`.
- **Normal path:** it prints the reasoning box and response panel, rings the bell, re-queues an interrupting message and any leftover `/steer` into `_pending_input`, and returns the response.

### A separately named transport: the TUI gateway

Desktop and TUI clients do not use `chat`. They send the JSON-RPC method `prompt.submit` (`tui_gateway/methods_prompt.py`), served by `tui_gateway/server.py`. That handler persists the session row and the submitted user row (`_persist_session_row_for_submit`) and starts the agent build. It then runs `_run_after_agent_ready` on a daemon thread, which calls `_run_prompt_submit` (`tui_gateway/prompt_turn.py`).

`_invoke_agent` calls the same `agent.run_conversation(...)` with a `_stream` callback that emits `message.delta`. `_complete_turn_payload` then builds the payload and `message.complete` is emitted. The two surfaces converge on `AIAgent.run_conversation` but stage, stream and deliver differently.

### Side paths on the detected graph

The highest-scoring static flows are narrow subsystems, not the turn lifecycle.

**Langfuse observability.** `on_post_llm_call` calls `_finish_trace` when the output has content and no tool calls. `on_api_request_error` calls `_finish_trace` only when `retryable is False`; otherwise it updates last_updated_at. `_finish_trace` calls `_get_langfuse`, which calls `_settle_client` under a lock. `_settle_client` calls `_build_client`, which reads keys through `_secret`, and `_secret` calls `get_secret` in `agent/secret_scope.py`. With a secret scope bound, `get_secret` returns the default on a miss when `serves_routed_profile()` is true. With no scope and multiplexing active, it raises `UnscopedSecretError`. The supplied evidence does not show how these plugin functions are registered against the `post_llm_call` hook.

**Computer use.** CuaDriverBackend.start calls `sandbox_mcp_invocation()` and, when an embedded daemon exists, `_EmbeddedCuaDaemon.start()`. `sandbox_mcp_invocation` calls `published_env()`. `published_env` calls `_launcher_pid()`, and `_launcher_pid` calls `_pid_alive`. `status` and `_sandbox_status` are on the detected path, but no excerpt shows them being called from these hops.

## Why it's shaped this way

As a CLI, Hermes keeps the terminal responsive by running the agent on a daemon thread while the calling thread polls for interrupts. This lets typed input cancel or redirect a turn mid-flight. The turn itself is split into small phase helpers that return explicit `action` verdicts (`fallthrough`/`continue`/`break`/`return`). That makes every early exit visible, and it lets several surfaces (CLI, TUI gateway) share one `run_conversation` while owning their own staging and delivery. Persisting the tool-call row before running tools, and closing failed tails in `_close_durable_failed_turn`, reflect the code's stated invariant: a resumed CLI session must see what actually happened.

## Where to read next

- `agent/turn_facade.py` — the admission boundary where a submitted message gets a durable lease, relay scopes and balanced cleanup.
- `agent/turn_finalizer.py` — where the transcript is persisted, the result dict is assembled and external memory is synchronized.
- `plugins/observability/langfuse/__init__.py` — the highest-ranked detected flow, showing how per-call observability closes or keeps traces open.
- `agent/secret_scope.py` — the profile-scoped credential resolution that the Langfuse path, and any plugin reading secrets, ends in.