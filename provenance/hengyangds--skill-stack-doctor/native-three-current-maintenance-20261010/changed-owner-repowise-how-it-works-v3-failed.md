## What this system does in one sentence

`hermes-agent` is a command-line agent that takes one user message, drives a model-call and tool-execution loop for that turn, persists the transcript to a SQLite session database before and after side effects, and returns a result dict whose `final_response` is the answer.

## A walk through one example

The declared entry points are `cli.py`, `hermes_cli/main.py`, `acp_adapter/__main__.py`, `acp_adapter/server.py` and `pm/cli.py`. The supplied source does not show how any of them reaches the agent turn, so this walk starts where the evidence starts: a caller invokes `AIAgent.run_conversation` (or `chat`, which returns `run_conversation(...)["final_response"]`), defined on TurnFacadeMixin in `agent/turn_facade.py`. The three detected flows are narrow subsystem paths and are covered separately at the end.

### Phase 1: Turn admission (`agent/turn_facade.py`)

TurnFacadeMixin.run_conversation first calls `cancel_background_review_for_live_turn(self)`. It then derives `effective_task_id` (the supplied `task_id` or a fresh UUID) and a `relay_turn_id`.

Inside its `try`, the first statement is `_review_queue.note_turn_started()`, balanced by `note_turn_finished()` in the `finally`. Next, `admit_durable_turn_lease` either returns an `early_result` or supplies a `lease` and a possibly replaced `conversation_history`. On an early result, the facade calls `carry_unadmitted_user_message` and returns it without running the loop.

For an admitted turn the facade does the following, in order:

1. It acquires a relay conversation with `relay_runtime.SESSION_COORDINATOR.acquire_conversation` and opens a turn with `begin_turn`.
2. It calls `start_task_run` when the relay turn is enabled.
3. It sets the conversation, affinity and accounting context tokens.
4. Inside `bind_subagent_parent`, `scoped_runtime_main` and `track_in_interrupt_scope`, it starts the lease and calls `run_conversation` from `agent/conversation_loop.py`.

### Phase 2: Turn setup (`agent/conversation_loop.py`)

The module-level `run_conversation` wraps `_run_conversation_turn` in `native_turn_images(user_message)`. `_run_conversation_turn` then does the following:

- It decodes an inline MoA preset via `_decode_inline_moa_turn` when no `moa_config` was passed.
- It calls `build_turn_context`, passing `_restore_or_build_system_prompt` as a callback. A `PreflightCompressionTimedOut` here ends the turn with `_preflight_timeout_result`.
- It resets per-turn agent state, such as `_incremental_persistence_failed` and `_last_turn_usage`.
- It seeds a `_LoopState` dataclass, which holds every local the loop threads through its phases.

Two branches can precede the loop. When `agent.api_mode == "codex_app_server"`, `_codex_app_server_turn` either returns the turn's result or returns `None` after activating a fallback. `play_prelude` may also return a result or signal a break.

### Phase 3: One iteration of the loop

Each phase is invoked through `_run_phase`. It passes the `_LoopState` fields a helper names as keyword arguments and copies the returned verdict's fields back by name. The loop then branches on the verdict's `action`.

An iteration runs these helpers in order:

1. `begin_iteration` (`agent/turn_iteration_prep.py`) applies a pending redirect and increments `api_call_count`. It returns `"break"` on an interrupt, an exhausted review input budget, or an exhausted iteration budget.
2. `prepare_iteration` drains a pending `/steer` into a standalone user row after the newest tool result. It also sanitizes tool-call arguments, neutralises interrupt-placeholder rows, and repairs role alternation.
3. `assemble_api_request`, `run_preflight_gate` and `announce_api_call` run next. The first two are imported phase helpers whose bodies are not in the supplied source.
4. `_run_api_retry_loop` runs `nous_rate_limit_guard`, `build_api_request`, `perform_api_call` and `check_api_response` while `retry_count < max_retries`. It routes `InterruptedError` to `handle_api_interrupt` and other exceptions to `handle_api_error`.
5. `apply_retry_restarts` consumes the `TurnRetryState` restart flags. It refunds the iteration budget for redirect and rebuilt-message restarts, bounded by `max_retries`.
6. `normalize_model_response` runs, and then the loop dispatches to `run_tool_round` if `s.assistant_message.tool_calls` is set, otherwise to `finish_text_response`.

### Phase 4: The provider call (`agent/turn_api_call.py`)

`perform_api_call` decides streaming with `_should_stream`. Streaming is off for `acp://` and `acp+tcp://` base URLs, for external-process providers, and when `_disable_streaming` is set.

The streaming path calls `agent._interruptible_streaming_api_call`. The non-streaming path calls `relay_llm.execute` around `agent._interruptible_api_call`. Either path is wrapped by `run_llm_execution_middleware`.

After the call, `perform_api_call` checks whether a redirect crossed the response. If one did, it discards the response and returns `"break"`, either arming restart_with_redirected_messages or marking the turn interrupted.

### Phase 5: A tool round (`agent/turn_tool_round.py`)

`run_tool_round` proceeds as follows:

1. It validates the calls with `validate_tool_calls`, expands local batches, then caps and deduplicates them.
2. It builds the assistant row with `stage_tool_call_message` and appends it to `messages`.
3. It calls `agent._flush_messages_to_session_db` before any tool runs. If that flush returns `False`, the round sets `_turn_exit_reason = "session_persistence_failed"` and returns `"break"` without executing tools.
4. Otherwise it calls `agent._execute_tool_calls`.
5. It honours _tool_guardrail_halt_decision and runs `compress_after_tool_results`.
6. It returns `"continue"` so the loop makes the next API call.

### Phase 6: Durable persistence (`agent/session_persistence.py`)

`_flush_messages_to_session_db` takes the per-agent persist lock and delegates to `_flush_messages_to_session_db_unlocked`. That function collects unflushed rows with `_db_flush_collect`, skipping ephemeral scaffolding and dicts already carrying `_DB_PERSISTED_MARKER`. It then writes them in one transaction through `_db_flush_write`, which calls `agent._session_db.append_messages_batch`.

On failure, `_db_flush_failed` classifies the error and may name a single retry. `"adopted"` means the session moved onto a live compression tip. `"healed"` means a deleted session row was recreated and the transcript is replayed.

### Phase 7: Finalization and unwinding (`agent/turn_finalizer.py`)

When the loop exits, `_run_conversation_turn` calls `finalize_turn`. In order, it:

1. Resolves iteration-budget exhaustion via `_resolve_budget_fallback`.
2. Synthesizes a visible close for a `pending_tool_result` tail.
3. Runs guarded cleanup steps, including a `_persist_step` that shapes the transcript tail and calls `agent._persist_session`.
4. Applies `transform_llm_output` and fires the `post_llm_call` hook through `_invoke_hook_safely`.
5. Assembles the `result` dict.
6. Calls `agent._sync_external_memory_for_turn`.
7. May spawn a background review.
8. Fires the `on_session_end` hook.

Back in the module-level `run_conversation`, the result passes through `export_current_turn_boundary` and `_close_durable_failed_turn`.

The facade then maps the result to a relay outcome and calls finish_logical_calls and `finish_task_run`. Its `finally` blocks end the relay turn, release the relay conversation, stop and release the lease, and reset the context tokens.

### Subsystem paths from the detected flows

These are static graph paths. The supplied source does not show the turn loop reaching them.

**Langfuse observability.** In `plugins/observability/langfuse/__init__.py`, `on_post_llm_call` ends the open generation. It calls `_finish_trace` when the response has no tool calls and has content. `on_api_request_error` calls `_finish_trace` only when `retryable is False`.

The client is resolved through this chain:

- `_finish_trace` obtains the client from `_get_langfuse`.
- `_get_langfuse` settles the client once, under a lock, via `_settle_client`.
- `_settle_client` calls `_build_client`.
- `_build_client` reads credentials through `_secret`.
- `_secret` calls `get_secret` in `agent/secret_scope.py`.
- `get_secret` consults `serves_routed_profile` when a scope is bound but misses the name.

The excerpts do not establish that the `post_llm_call` hook fired by `finalize_turn` is what invokes `on_post_llm_call`.

**Computer use.** CuaDriverBackend.start in `tools/computer_use/cua_backend.py` calls `sandbox_mcp_invocation()` to decide whether the driver runs inside the terminal backend's sandbox. It starts `self._embedded_daemon` when one is set, before `self._session.start()`.

`sandbox_mcp_invocation` calls `published_env` in `tools/bot_desktop/runtime.py`, which calls `_launcher_pid`, which calls `_pid_alive`. Separately, `status` calls `_launcher_pid` and `published_env`, and delegates to `_sandbox_status` for a sandbox-placed screen.

_EmbeddedCuaDaemon.start in `tools/computer_use/cua_backend_daemon.py` spawns the driver process and polls _socket_ready until a startup deadline. The excerpts do not show that `self._embedded_daemon` is an _EmbeddedCuaDaemon.

## Why it's shaped this way

The turn is split into an admission façade, a thin loop, and phase helpers that return verdicts (`"fallthrough"`, `"continue"`, `"break"`, `"return"`). Every exit, whether success, interrupt, retry exhaustion or persistence failure, therefore funnels into `finalize_turn` or returns a typed result dict that a host can render. The persist-before-execute step in `run_tool_round` is documented in its own docstring as a durability invariant: a resumed session must see the executed tool block even if a destructive tool restarts the process. The façade's nested `finally` blocks keep the lease, relay turn and context tokens balanced on every exit path, including early returns.

## Where to read next

- `agent/conversation_loop.py` — the loop skeleton, where `_LoopState` and `_run_phase` show how every phase helper is wired.
- `agent/turn_finalizer.py` — the single post-loop chokepoint where the transcript tail is shaped, persisted and turned into the result dict.
- `plugins/observability/langfuse/__init__.py` — a concrete hook consumer, showing how a generation and trace are closed on response or error.
- `tools/computer_use/cua_backend.py` — the boundary where a tool backend chooses sandbox or host placement and starts its driver session.