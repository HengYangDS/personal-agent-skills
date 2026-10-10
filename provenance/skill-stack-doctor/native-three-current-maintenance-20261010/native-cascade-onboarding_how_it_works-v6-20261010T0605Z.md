## What this system does in one sentence

Hermes is a personal AI agent. It accepts a user message from one of its surfaces (CLI, TUI, Desktop or messaging), runs a tool-calling conversation turn against a model provider, makes the transcript durable in the session database, and returns the final response to the surface that asked.

## A walk through one example

This walk uses the interactive CLI. The other surfaces enter the same agent through their own code: the TUI and Desktop backend go through `tui_gateway/server.py` and its prompt handlers, and the messaging gateway uses its own runner. The CLI turn is implemented by CLIChatTurnMixin.chat in `hermes_cli/cli_chat_turn_mixin.py`. Its module docstring says the mixin is bound onto `HermesCLI` through the MRO and imports `cli` symbols lazily. The excerpts here do not show how `cli.py` dispatches input to `chat`, so this page starts at `chat` itself.

The ranked static flows for this repository (_EmbeddedCuaDaemon.start in `tools/computer_use/cua_backend_daemon.py`, and the Langfuse hooks in `plugins/observability/langfuse/__init__.py`) are narrow subsystem paths. They are covered in a short section near the end. They are not used to describe the turn lifecycle.

### Admitting the turn on the CLI surface

`chat(message, images, voice_input)` first installs the secret-capture callback and resets _last_turn_interrupted to `False`. The setup that follows has a fixed order, and only some of its branches stop the turn:

- If `_ensure_runtime_credentials()` fails, `chat` returns `None` immediately.
- `_resolve_turn_agent_config(message)` produces a `turn_route`. If its `signature` differs from _active_agent_route_signature, `_retire_agent(self)` retires the current agent. This branch does not return. Execution continues with initialization.
- When `self.agent` is `None`, `chat` prints an "initializing agent" line.
- If `_init_agent(model_override=..., runtime_override=..., request_overrides=...)` fails, `chat` returns `None`.
- If `self.agent` is still `None` after that, `chat` returns `None`.

On the normal path, `chat` then runs `_sync_fallback_chain_with_config(agent)` and routes attached images with `_chat_route_images`. Images are either attached as native content parts or described as text through _preprocess_images_with_vision.

For a plain string message that is not a `TimelineNotification`, `_chat_expand_context_references` expands `@file:`, `@diff` and `@folder:` references. If injection is refused, `chat` returns the refusal text as `blocked` and no turn runs. Otherwise the message passes through `_sanitize_surrogates`.

`_chat_stage_user_message` takes the agent's `_session_persist_lock` and does four things:

1. Clears the previous turn's persist overrides.
2. Builds a timestamped user dict.
3. Stores that dict as `agent._pending_cli_user_message`.
4. Appends it to `self.conversation_history`.

### Running the agent on a worker thread

Inside a `notification_policy_snapshot`, `chat` creates a `_ChatTurn` and enters a `try` block:

1. It resets stream state.
2. It arms voice and streaming-TTS through `_chat_setup_turn_audio`.
3. It starts a daemon thread whose target is `_chat_run_agent`.
4. It calls `_chat_monitor_agent_thread`, `_chat_settle_turn` and `_chat_render_turn`, in that order.

If an `Exception` is raised in that block, `chat` prints the error and returns `None`. That block's `finally` calls `_chat_release_turn_audio(turn)`.

The docstring of `_chat_release_turn_audio` says "Every exit path". In the code, though, it runs only from this `try`/`finally`. The earlier returns for credentials, initialization and blocked context references never reach it. For present behaviour, follow the code.

`_chat_run_agent` binds the thread-local approval, sudo, secret and vault callbacks, plus the approval session key. It then builds the model-facing `agent_message` by adding the voice prefix, the one-shot model and skill notes, and the speech-interrupted note. Next it calls:

```python
self.agent.run_conversation(
    user_message=agent_message,
    conversation_history=self.conversation_history[:-1],
    stream_callback=...,
    task_id=self.session_id,
    persist_user_message=_persist_clean_user_message,
    moa_config=_moa_cfg,
)
```

`persist_user_message` carries the clean text whenever notes or a voice prefix changed the API-facing message. If `run_conversation` raises, `_chat_run_agent` stores a synthesized failure dict in `turn.result`, with `failed: True` and a `chat_error_response` text. Its `finally` restores a one-turn model snapshot, flushes credit notices and unbinds the callbacks.

While the thread runs, `_chat_monitor_agent_thread` polls `_interrupt_queue` every 0.1 s:

- An input that arrives while a clarify prompt is active is parked on `_pending_input`.
- Any other input calls `self.agent.interrupt(interrupt_msg)` and ends polling.
- After an interrupt, the monitor joins the thread in 0.2 s slices for at most 10 s. Otherwise it does a single `join(timeout=30)`.

### Admission and the turn lease in TurnFacadeMixin.run_conversation

`AIAgent` in `run_agent.py` includes `TurnFacadeMixin` from `agent/turn_facade.py`, so `agent.run_conversation` resolves to the facade.

The facade first calls `cancel_background_review_for_live_turn(self)`. Inside its `try` it then calls `_review_queue.note_turn_started()` and `admit_durable_turn_lease(...)`. If `admission.early_result` is not `None`, it carries the unadmitted user message into that result, sets the relay outcome to `"cancelled"` or `"timed_out"`, and returns early.

Otherwise it:

1. Acquires a relay conversation lease and begins a relay turn.
2. Calls `start_task_run` when the relay turn is enabled.
3. Sets the conversation, affinity and accounting context variables.
4. Inside `bind_subagent_parent`, `scoped_runtime_main` and `track_in_interrupt_scope`, calls `lease.start()` and then `agent.conversation_loop.run_conversation(...)`. An inner `finally` stops the lease refresher.

The result is classified as `cancelled`, `failed` or `success` and passed to finish_logical_calls and `finish_task_run`. If a `BaseException` escapes, it is classified, the relay and task run are finished with that outcome, and the exception is re-raised.

The facade's outer `finally` performs the following cleanup:

- ends the relay turn;
- releases the relay conversation;
- stops, joins, clears and releases the lease;
- resets activity labels and the scoped context variables;
- calls `note_turn_finished()`.

This cleanup belongs to the facade's own `try`/`finally`. It does not prove that every other layer finalizes in the same way.

### The conversation loop and its early returns

agent/conversation_loop.py::run_conversation wraps `_run_conversation_turn` in `native_turn_images(user_message)`, with a `finally` that calls `end_voice_turn_route`. Afterwards it does three things:

- stamps the turn boundary with `export_current_turn_boundary`;
- records `user_intervened`;
- calls `_close_durable_failed_turn`, which appends an assistant boundary row when a non-completed, non-context-pressure turn left `user` as the durable tail.

`_run_conversation_turn` performs per-turn setup:

1. Decodes an inline MoA preset.
2. Resets per-turn agent flags.
3. Refreshes `.env` credentials.
4. Calls `build_turn_context`.

Several branches return before the loop's finalization:

- A `PreflightCompressionTimedOut` returns `_preflight_timeout_result`.
- `api_mode == "codex_app_server"` returns the codex result unless a fallback was activated.
- `play_prelude` can return a result.

The main `while` loop continues while iteration budget remains, or while a grace call is allowed. Each iteration runs:

1. `begin_iteration`, which can `break` on an interrupt, an exhausted review budget or an exhausted iteration budget.
2. `prepare_iteration`.
3. `assemble_api_request`.
4. `run_preflight_gate`, which can `return`, `break` or `continue`.
5. `announce_api_call`.

`_run_api_retry_loop` then makes the provider call:

- `nous_rate_limit_guard` can return a failed result or arm a fallback.
- `build_api_request` builds the request.
- `perform_api_call` runs the request through `run_llm_execution_middleware`. It uses `_interruptible_streaming_api_call` when `_should_stream` allows it, and `relay_llm.execute` otherwise. It returns `"break"` when a redirect crossed the response.
- `check_api_response` validates the response.
- An `InterruptedError` goes to `handle_api_interrupt`, which keeps any streamed partial text, calls `_persist_session` and breaks.
- Any other exception goes to `handle_api_error`.

Any result dict from that loop is returned directly from `_run_conversation_turn`. `apply_retry_restarts` then decides whether to `break` or `continue`, or to fall through when a response exists. `normalize_model_response` can `return` or `continue`. Finally, the loop dispatches to `run_tool_round` when the assistant message has tool calls, or to `finish_text_response` when it does not. An exception in this part of the loop goes to `handle_outer_loop_error`.

### One tool round in `run_tool_round`

`run_tool_round` in `agent/turn_tool_round.py` separates four kinds of outcome.

**Pre-execution canonical append failure.** After `validate_tool_calls` (which can itself `return` or `continue`), batch expansion, delegate capping and deduplication, the round runs `stage_tool_call_message`. It appends the assistant tool-call row and adds error rows for invalid calls in a mixed batch. It then calls `agent._flush_messages_to_session_db` before running any tool. If that flush raises or returns `False`, the round:

- records `_last_persistence_error_cause`, using `"unknown"` if no cause was set;
- sets `_turn_exit_reason = "session_persistence_failed"`, an empty `final_response` and `failed = True`;
- returns `"break"`.

No tools run in this case.

**Execution, then post-execution persistence failure or guardrail halt.** On success, the round emits interim assistant text and closes open stream boxes. It then calls `_execute_tool_calls` and `finish_tool_round`.

- If `_incremental_persistence_failed` is set, the round sets `session_persistence_failed` and returns `"break"`.
- Otherwise, if _tool_guardrail_halt_decision is set, the round builds the halt reply, appends it as an assistant message, prints it, streams it, and returns `"break"`.

**Post-tool compression.** The round resets `truncated_tool_call_retries` and refunds the iteration when `execute_code` was the only tool. It then calls `compress_after_tool_results` and copies the compressed messages, prompt and counters back into its locals. If _ptc.end_turn is true, it returns `"break"` immediately.

**Ordinary continuation.** Only when _ptc.end_turn is false does the round set `agent._session_messages`, call `agent._touch_activity(...)`, and return `"continue"` for the next API call.

### Durability

SessionPersistenceMixin._persist_session in `agent/session_persistence.py` takes the persist lock and then:

1. drops trailing empty-response scaffolding;
2. calls `_flush_messages_to_session_db`;
3. drains token counts;
4. calls `note_turn_persisted`.

`_flush_messages_to_session_db_unlocked` returns `None` when `_persist_disabled` is set or there is no `_session_db`. Otherwise it collects un-flushed rows, skipping ephemeral scaffolding and dicts that already carry `_DB_PERSISTED_MARKER`. It writes them in one append_messages_batch transaction through `_db_flush_write` and returns `True`.

On an exception, `_db_flush_failed` classifies the cause. It allows at most one retry: `"adopted"` for a compression tip, or `"healed"` for a recreated session row. In every other case the flush returns `False`.

### Finalization, optional memory sync and the result

When the loop exits by `break` or by running out of budget, `finalize_turn` in `agent/turn_finalizer.py` builds the result. It:

1. resolves an iteration-budget fallback;
2. turns a silent stop on a pending tool result into a failed turn with a visible message;
3. computes `completed`;
4. runs guarded cleanup steps: the deferred title upgrade, `_save_trajectory`, `_cleanup_task_resources`, and a `_persist_step` that closes the transcript tail, applies `apply_llm_output_transform`, optionally micro-compacts and calls `_persist_session`;
5. adds the file-mutation footer and the abnormal-exit explanation;
6. fires the `post_llm_call` hook;
7. sanitizes surrogates in `final_response`;
8. assembles the result dict, including `pending_steer` and `cleanup_errors` when present.

Some steps after the result is assembled are conditional:

- **External memory.** `agent._sync_external_memory_for_turn(...)` returns early for an interrupted turn, and when there is no memory manager, final response or original user message. Otherwise it calls `_memory_manager.sync_all(...)`, and then `queue_prefetch_all(...)` unless `is_trivial_prompt` matches. The `MemoryProvider` docstring in `agent/memory_provider.py` describes `sync_turn` and `queue_prefetch` as the provider-side per-turn calls driven by MemoryManager.
- **Background review.** `_spawn_background_review` runs only for a non-interrupted turn with a response, when review is not skipped and a memory or skill review is due.
- **Session-end hook.** The `on_session_end` lifecycle hook fires unless persistence is disabled.

### Delivery back to the CLI

After the worker thread ends, `_chat_settle_turn`:

- freezes the prompt timer;
- stores `_last_turn_result`;
- flushes the stream;
- drains TTS;
- replaces `conversation_history` with `result["messages"]`;
- adopts a rotated `agent.session_id`.

`_chat_render_turn` then reads `final_response`:

- A notification-muted turn only re-queues any pending input and returns `None`.
- A failed or partial result with an empty response is replaced by `chat_error_response`.
- Otherwise the reasoning box and the response panel are printed, a pending interrupt message and any `pending_steer` are pushed onto `_pending_input`, and the response is returned.

### The same agent behind the TUI and Desktop surface

In `tui_gateway/methods_prompt.py`, the `prompt.submit` handler admits the turn with `_lock_in_submit_turn`. It persists the session row and the submitted user row with `_persist_session_row_for_submit`, then starts a thread that runs `_run_after_agent_ready`. That thread calls `_run_prompt_submit` in `tui_gateway/prompt_turn.py`.

`_run_prompt_submit` gates on `_admit_prompt_turn`. Its worker then runs `_prepare_turn_input` and `_invoke_agent`, which calls `agent.run_conversation`. It delivers the outcome by emitting `message.complete` with the payload built by `_complete_turn_payload`.

### Observability and computer-use paths beside the turn

`finalize_turn` invokes a `post_llm_call` hook. Separately, `plugins/observability/langfuse/__init__.py` defines:

- `on_post_llm_call`, which ends the open generation and calls `_finish_trace` when the output has content and no tool calls;
- `on_api_request_error`, which marks the generation as `ERROR` and calls `_finish_trace` only when `retryable is False`.

`_finish_trace` obtains its client through `_get_langfuse`. That client is built by `_settle_client` and `_build_client`, and credentials are read through `_secret` and `agent/secret_scope.py::get_secret`.

The computer-use path is a separate graph region. CuaDriverBackend.start checks `sandbox_mcp_invocation()` and, when an embedded daemon exists, calls _EmbeddedCuaDaemon.start. That method spawns the driver and polls for socket readiness until its timeout. `published_env`, `_launcher_pid`, `_pid_alive`, `status` and `_sandbox_status` in `tools/bot_desktop/runtime.py` also appear on that detected path. The excerpts do not establish when these run relative to a conversation turn.

## Why it's shaped this way

For an interactive CLI, the turn runs on a daemon worker thread while the foreground polls an interrupt queue. Typed input can therefore interrupt the turn or be re-queued, and the prompt does not freeze.

The loop is split into phase helpers that each return an explicit verdict (`return`, `break`, `continue` or `fallthrough`). Each stop condition, such as a persistence failure, a guardrail halt or a post-tool compression end, is visible at the call site instead of being buried in one long function. Persisting before tools execute, and finalizing through guarded cleanup steps, keeps the durable transcript in step with what the user saw across the CLI, TUI and Desktop surfaces that share the same agent.

## Where to read next

- `hermes_cli/cli_chat_turn_mixin.py`: the CLI surface boundary, from admission through thread monitoring to rendering and re-queuing.
- `agent/turn_facade.py`: turn admission, the durable lease, and the scoped relay and context cleanup around the loop.
- `agent/turn_tool_round.py`: persist-before-execute, the post-execution stop branches, and the conditional continuation.
- `agent/turn_finalizer.py`: result assembly, durable persistence, external memory sync and post-turn hooks.