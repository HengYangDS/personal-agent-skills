## What this system does in one sentence

`hermes-agent` is a personal AI agent runtime that admits one user turn from a surface — CLI, TUI/Desktop, ACP or a messaging gateway — drives it through a tool-calling conversation loop against a model provider, persists the transcript durably as it goes, and returns a finalized turn result that the surface renders and delivers.

## A walk through one example

The worked example below is the interactive CLI (`cli.py`, dispatched through `hermes_cli/main.py`), because its turn path is covered end to end by exact source. It is one surface among several: `tui_gateway/server.py` runs the TUI/Desktop surface through `tui_gateway/prompt_turn.py`, and `acp_adapter/server.py` / `acp_adapter/__main__.py` are separate declared entry points. All of these converge on the same `AIAgent.run_conversation` façade.

### Surface admission in the CLI chat turn

CLIChatTurnMixin.chat in `hermes_cli/cli_chat_turn_mixin.py` registers `set_secret_capture_callback(self._secret_capture_callback)` and resets `self._last_turn_interrupted = False`, so an early return leaves the flag False.

The admission steps that follow are not uniform guards:

- `if not self._ensure_runtime_credentials(): return None` — a credential failure ends the call with no turn.
- `turn_route = self._resolve_turn_agent_config(message)`; when `turn_route["signature"] != self._active_agent_route_signature`, `_retire_agent(self)` runs and the method **continues** into initialization. This is a rebuild, not an exit.
- `if not self._init_agent(model_override=..., runtime_override=..., request_overrides=...): return None`, and a following `if agent is None: return None` — agent-initialization failure ends the call.

With an agent in hand, `self._sync_fallback_chain_with_config(agent)` adopts `fallback_providers` edits made while the chat was open, `self._chat_route_images(message, images)` chooses native content parts or vision pre-description, and for plain strings `self._chat_expand_context_references(message)` expands `@file:` / `@diff` / `@folder:` references — returning the refusal text directly when injection was blocked — before `_sanitize_surrogates` runs.

`self._chat_stage_user_message(agent, message)` then appends the staged user dict to the transcript under the agent's `_session_persist_lock`, clearing the prior turn's `_persist_user_message_*` override fields first, and publishes it as `agent._pending_cli_user_message`.

### Running the turn on a worker thread

Inside a `notification_policy_snapshot(agent, "cli", ...)` scope, `chat` builds a `_ChatTurn`, computes `turn.mute_notification_reply` from `diagnostic_turn_muted(...)`, arms voice/TTS state via `_chat_setup_turn_audio`, and starts a daemon thread running `self._chat_run_agent`. The calling thread then polls `_chat_monitor_agent_thread`, which drains self._interrupt_queue, calls `self.agent.interrupt(interrupt_msg)` when a message lands, and otherwise joins the worker. The method's own `except Exception` prints a model-error line and returns `None`; its `finally` calls `self._chat_release_turn_audio(turn)`.

`_chat_run_agent` binds thread-local callbacks (sudo, approval, secret capture, vault prompts), prepends one-shot `/model` and `/reload-skills` notes plus `SPEECH_INTERRUPTED_NOTE`, and calls `self.agent.run_conversation(user_message=agent_message, conversation_history=self.conversation_history[:-1], stream_callback=..., task_id=self.session_id, persist_user_message=_persist_clean_user_message, moa_config=_moa_cfg)`. If `run_conversation` raises, it logs and synthesizes a `turn.result` with `failed: True` and text from `chat_error_response`.

### Turn admission, leases and relay scopes

TurnFacadeMixin.run_conversation in `agent/turn_facade.py` is the façade the surfaces call. It cancels any background review for the live turn, mints `effective_task_id` and `relay_turn_id`, and opens a `try` whose first statement is `_review_queue.note_turn_started()`. It then calls `admit_durable_turn_lease(...)`; when `admission.early_result is not None` it calls `carry_unadmitted_user_message(...)`, sets `relay_outcome` to `"cancelled"` or `"timed_out"`, and returns that early result — no loop runs. Otherwise it takes `admission.lease` and `admission.conversation_history`, acquires a relay conversation lease and turn through relay_runtime.SESSION_COORDINATOR, conditionally calls `start_task_run`, and sets conversation, affinity and accounting ContextVar scopes.

Under `bind_subagent_parent(self)`, `scoped_runtime_main({})` and `track_in_interrupt_scope(self)` it starts the lease and calls `agent.conversation_loop.run_conversation`, with an inner `finally` that calls `lease.stop_refresher()`. On return it derives `relay_outcome` from `terminal.get("interrupted")` / `terminal.get("failed")`, finishes logical calls and the task run, and returns the result. A `BaseException` handler reclassifies the outcome, finishes the task run with the error, and re-raises.

This cleanup is scoped to **this** method's own nested `try/finally`: it ends the relay turn, releases the conversation lease, stops/joins/clears/releases the durable lease, calls `self._reset_activity_labels_after_turn()`, resets the accounting/conversation/affinity tokens and balances `note_turn_finished()`. It does not establish that every exit in the loop below shares one finalization path — `agent/conversation_loop.py` has its own source-defined early returns.

### The conversation loop and its iteration phases

`run_conversation` in `agent/conversation_loop.py` wraps `_run_conversation_turn` in `native_turn_images(user_message)` with a `finally` that calls `end_voice_turn_route(agent)`, then stamps the turn boundary via `export_current_turn_boundary`, records `result["user_intervened"]`, and calls `_close_durable_failed_turn(agent, result)` — which appends a Hermes-authored assistant boundary row when a failed turn left `user` as the durable tail, explicitly excluding the context-pressure classes.

`_run_conversation_turn` resets per-turn agent state, refreshes env credentials, and calls `build_turn_context(...)`. A `PreflightCompressionTimedOut` there returns `_preflight_timeout_result(...)` without any provider call. When `agent.api_mode == "codex_app_server"`, `_codex_app_server_turn` may return the whole turn result, or fall through after a fallback activation. A scripted `prelude` can return or break before the loop.

The loop itself runs phase helpers through `_run_phase`, each returning a verdict action: `begin_iteration` (`agent/turn_iteration_prep.py`) can break on interrupt, review input budget or iteration budget; `prepare_iteration` drains `/steer`, injects budget notices, sanitizes tool-call arguments, neutralizes interrupt-placeholder ghost rows and repairs role alternation; `assemble_api_request` and `run_preflight_gate` can return, break or continue; `announce_api_call` emits the verbose summary or starts the quiet spinner. `_run_api_retry_loop` then wraps `nous_rate_limit_guard`, `build_api_request`, `perform_api_call` and `check_api_response`, with `handle_api_interrupt` for `InterruptedError` and `handle_api_error` for other exceptions. `apply_retry_restarts` consumes the `TurnRetryState` restart flags in priority order, and `normalize_model_response` precedes the branch into `run_tool_round` (when `s.assistant_message.tool_calls` is set) or `finish_text_response`.

### One tool round, with its distinct exits

`run_tool_round` in `agent/turn_tool_round.py` validates the batch (`validate_tool_calls` can itself return or continue), expands local tool batches, caps delegate calls, deduplicates, normalizes provider tool-call ids, and stages the assistant tool-call row via `stage_tool_call_message` before appending it. Invalid calls in a mixed batch get error `tool` rows and are dropped from execution. Its exits are separate:

- **Pre-execution canonical append failure.** `agent._flush_messages_to_session_db(messages, conversation_history)` runs inside a `try`; an exception classifies the cause through `classify_persistence_error` and logs a warning. When `_tool_turn_persisted is False`, the round sets an `"unknown"` cause if none was recorded, sets `_turn_exit_reason = "session_persistence_failed"`, `final_response = ""`, `failed = True`, and breaks — the tools never run from process-only state.
- **Execution.** Otherwise interim commentary is emitted (unless `duplicate_previous_interim`), open streaming boxes are flushed with `agent.stream_delta_callback(None)`, and `agent._execute_tool_calls(...)` runs, followed by `finish_tool_round(agent)`.
- **Post-execution incremental persistence failure.** If `agent._incremental_persistence_failed` is set, the same `session_persistence_failed` exit reason, empty response and `failed = True` break the turn so an un-canonical tool result is never sent to the model.
- **Guardrail halt.** If `agent._tool_guardrail_halt_decision is not None`, the round sets `_turn_exit_reason = "guardrail_halt"`, builds `agent._toolguard_controlled_halt_response(decision)`, emits a diagnostic status, appends that text as an assistant row, prints and streams it, and breaks.
- **Post-tool compression.** On the ordinary path the round resets `truncated_tool_call_retries`, sets _stream_needs_break, refunds the iteration when the only tool was `execute_code`, and calls `compress_after_tool_results`, rebinding `messages`, `active_system_prompt`, `conversation_history`, `compression_attempts`, `final_response`, `_turn_exit_reason` and `current_turn_user_idx`. **If _ptc.end_turn is true the round breaks immediately.**
- **Ordinary continuation.** **Only when _ptc.end_turn is false** does the round set `agent._session_messages = messages`, call `agent._touch_activity(f"tool results posted, continuing iteration #{api_call_count}")`, and return `continue` for the next API call.

### Durability of the transcript

Persistence lives in `agent/session_persistence.py`. `_flush_messages_to_session_db_unlocked` returns `None` for persistence-disabled agents, collects un-flushed rows with `_db_flush_collect`, and writes them in one transaction via `_db_flush_write` → SessionDB.append_messages_batch, carrying the compression-lock holder and turn-lease holder. Deduplication is the intrinsic `_DB_PERSISTED_MARKER` stamped on each written dict, not positional slices or an `id(msg)` set. On failure `_db_flush_failed` classifies the error and names at most one retry: `"adopted"` after `_db_flush_adopt_compression_tip`, `"healed"` after a confirmed-missing session row is recreated and markers are stripped for a full replay, or `None` to fail closed and return `False` — which is exactly the signal `run_tool_round` treats as a stop.

### Finalization, optional memory sync and delivery

`finalize_turn` in `agent/turn_finalizer.py` resolves budget exhaustion (`_resolve_budget_fallback`, including the kanban `timed_out` receipt), mints `pending_tool_result` for a non-interrupted turn whose tail is a raw `tool` row, derives `completed`, and runs each cleanup through `_guarded_cleanup` so a failure is recorded in `cleanup_errors` rather than losing the response. Its `_persist_step` drops scaffolding, rebinds `final_response` from the stream via `_recover_final_from_stream`, applies `apply_llm_output_transform`, closes the transcript tail, optionally micro-compacts, and calls `agent._persist_session(messages, conversation_history)`. It then logs the exit reason, appends the file-mutation footer, explains abnormal exits, and fires `transform_llm_output` plus the `post_llm_call` lifecycle hook through `_apply_output_hooks` / `_invoke_hook_safely` — the observability plugin in `plugins/observability/langfuse/__init__.py` exposes `on_post_llm_call`, which is on the detected path toward `_finish_trace` and credential reads through `agent/secret_scope.py::get_secret`.

Memory synchronization is optional and conditional. `finalize_turn` calls `agent._sync_external_memory_for_turn(...)`, whose body in `run_agent.py` returns immediately when the turn was interrupted or when there is no _memory_manager, no `final_response` or no `original_user_message`; otherwise it calls `self._memory_manager.sync_all(...)` and, when `is_trivial_prompt(user_text)` is false, `queue_prefetch_all(...)`. The provider contract those calls target is declared in `agent/memory_provider.py`. A background memory/skill review is spawned only when there is a response, the turn was not interrupted, `skip_background_review` is unset, and a review was requested.

Back on the CLI side, `_chat_settle_turn` freezes the prompt timer, stores `self._last_turn_result`, flushes streams, drains the TTS queue, adopts `turn.result["messages"]` as `self.conversation_history`, and re-syncs `self.session_id` when mid-turn compression rotated `agent.session_id`. `_chat_render_turn` then returns `None` for a muted notification turn (after parking any pending message), substitutes `chat_error_response` text when `failed`/`partial` left an empty `final_response`, resolves the interrupt through `_chat_resolve_interrupt`, prints the reasoning box and response panel (including the billing CTA when `failure_reason == "billing"`), rings the bell, re-queues interrupt messages and any `pending_steer` onto self._pending_input, and returns the response string. On the TUI/Desktop surface the equivalent delivery is `_complete_turn_payload` in `tui_gateway/prompt_turn.py`, which emits `message.complete` with a `persisted_turn` receipt built from committed row ids.

## Why it's shaped this way

The surface entry (CLIChatTurnMixin.chat) does admission, staging and rendering, while TurnFacadeMixin.run_conversation owns leases, relay and accounting scopes and `agent/conversation_loop.py` owns the model/tool iteration — so a second surface such as `tui_gateway/prompt_turn.py` reuses the same façade without duplicating turn semantics. Splitting the loop into phase helpers that return verdict actions (`continue`, `break`, `return`) keeps each failure class — interrupt, budget, persistence, guardrail, compression — as its own named exit with its own `_turn_exit_reason`, which is what lets `finalize_turn` explain the stop instead of emitting a silent empty reply. Persisting the tool-call turn before executing tools, and treating a `False` flush as a stop, is the durability invariant the code states directly: resume must see the executed block if a destructive tool restarts Hermes.

## Where to read next

- `hermes_cli/cli_chat_turn_mixin.py` — the CLI surface boundary: credential/agent admission, user-message staging, the worker thread, and post-turn rendering.
- `agent/turn_facade.py` — where a staged message becomes an admitted turn with a durable lease and relay/accounting scopes.
- `agent/conversation_loop.py` — the iteration loop and the full set of source-defined early returns for one turn.
- `agent/turn_tool_round.py` — one tool round, with persist-before-execute, guardrail halt and post-tool compression as distinct exits.
- `agent/turn_finalizer.py` — result assembly, guarded cleanups, output hooks and the conditional external-memory sync.