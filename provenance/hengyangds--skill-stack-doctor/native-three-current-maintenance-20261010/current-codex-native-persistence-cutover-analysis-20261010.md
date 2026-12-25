# Hermes persistence and MCP cutover: source-bounded decision

## Decision

Preserve the existing Hermes session, configuration, source and model. Complete the original single-workload withdrawal through its sole ToolHive owner, and judge withdrawal by a refused call from the already-connected consumer after native stop is terminal. Restore that same workload before continuing. Do not delete a live session, reset a cache, create a substitute connection or change a vendor implementation to obtain a passing result.

This is an actual read-only Codex task using the currently registered RepoWise and Semantica tools, followed by full source inspection. It does not establish reliable natural Skill triggering, an executed Hermes turn, real pending consent or whole-index completeness. The later original-owner lifecycle is accepted below at its exact consumer boundary; this independent connection missed the stopped-window refusal.

## What persists and why it matters

The complete `agent/session_persistence.py` at Hermes source `5ccb59b09523b60a4357435e65934949ce1c9a53` is 31,171 bytes, SHA256 `9c6f6bb2e0e785ee53499cbb0997a0e628f91991abd4c2cfb0d51a3afe5d2f4e`. The current physical source equals that immutable blob.

- `_persist_session` drops only trailing empty-response scaffolding, retains the live messages and calls the SQLite flush under the existing per-agent lock. A clean user-text override is applied to the written row, not blindly substituted into the live API transcript.
- `_db_flush_collect` omits declared ephemeral recovery scaffolding and intrinsically marked durable messages. The historical-prefix and one-shot identity seeds are converted into durable markers; these are not evidence that a currently withdrawn Skill remains callable.
- `_db_flush_write` appends a batch through the original SessionDB transaction, then synchronizes durable markers. The flush returns failure without claiming those messages durable if its classified recovery cannot complete.
- A confirmed missing session row can be recreated and the complete in-memory transcript replayed. A compression-closed row can adopt the live continuation with one bounded retry. Thus deleting a row under a live Agent is not an acceptable Skill or MCP withdrawal test.
- Replaced or corrupt database handles have a distinct classified path and may divert the public transcript through the native recovery owner. This source observation does not authorize reading the user's actual store, manufacturing corruption or activating that path.

The most relevant source boundaries are lines 146-182 (unanswered-turn adoption), 249-306 (collection and write), 340-410 (classified recovery), 435-454 (exit persistence) and 474-513 (bounded flush). No production transcript or private database rows were read for this task.

## What the actual MCP calls establish

All four RepoWise tools were called through this Codex conversation's original native registration, not a new CLI/SDK connection.

| Call                                                                                              | Observed result                                                            | Limit                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_overview(include=["content","tour","outline"])`                                              | Complete 10,133-byte current overview essay, indexed commit `5ccb59b09523` | Structural outline and module sections are budget-reduced; the original guided tour starts at `README.es.md`, not a qualified complete English onboarding |
| `get_context` for `agent/session_persistence.py::SessionPersistenceMixin`, `full_doc`, noncompact | Complete 2,652-byte deterministic file documentation                       | Not the complete 31,171-byte source; the latter was read separately                                                                                       |
| `get_dependency_path` from `run_agent.py` to `agent/session_persistence.py`                       | One direct import hop; `runtime_breakage_proven=false`                     | A source relation, not an executed lifecycle                                                                                                              |
| `get_health` scoped to the same file                                                              | All 17 stored findings and the one stored metric returned                  | `source_bytes_verified=false`; no recomputation; broad exception catches are review cues, not independently proved defects                                |

These results are useful for choosing the persistence boundary and avoiding a destructive session test. They do not warrant deleting the low-severity catches, changing the source, treating a transport exit as semantic success, or claiming the whole learning loop improves real tasks.

The complete original payloads, including omission references and timing fields, are retained in `current-codex-native-tool-responses-20261010.json`. An initial caller-only `TextEncoder` assumption failed without an external effect. No result or time was invented for that failure.

## Independent Semantica integration acceptance

The MEMORY owner changed only its own `ExplorerBoundary` CSP and one regression at commit `2c2202ecf79c1e419f4062eb1d635d83ee4e4519`: `worker-src 'self' blob:` admits the original local layout worker while the existing script, network, credential and graph-write boundaries remain unchanged.

Independent full-file comparison finds all 500 original installed package identities and all 192 protected sources in each of the canonical and lane checkouts unchanged. The two owned files equal their immutable commit bodies. Runtime graph/database/plist carriers were checked by non-secret metadata only, not read or rehashed.

The owner retained an authentic RED, 30 focused passes, 564 locked passes with 15 existing deselections, and eight native integration passes. The original unselected integration invocation and early readiness refusal remain failures. Original production source, Focus and provenance observations match the full 1,364-byte public README.

This Codex connection also exercised the original Semantica `search` then exact `node` read. Both complete bodies equal that README. The caller's unsupported `mode="nodes"` result is retained before its schema-qualified correction. This does not establish keyword-in-body search, universal refresh, preboot continuity or the whole MEMORY goal.

## Original transaction and later acceptance

The first earlier RepoWise withdrawal did not retain its exact stop/refusal results before an instantaneous-listener assertion. The second stop had `exit=0` but `deadline_reached=true` at its 30-second caller boundary. Neither becomes a pass because later reads work.

The supported `thv stop --timeout` controls workload stopping, not the complete command's caller deadline. The newly available actual Codex registration and a separately bounded native stop envelope are material prerequisites for a new owner-coordinated journey, not a reason to replay unchanged failures.

The original pre-transaction recommendation is retained in full in [the native response and correction capture](current-codex-native-restoration-only-and-correction-20261010.json). Its sole-writer boundary and recovery requirement remain valid; its pending-state description is superseded only by the later evidence below.

The [complete original lifecycle receipt](current-repowise-lifecycle-original-accepted.json) binds the same image and `http://127.0.0.1:21976/mcp`. Original `thv stop --timeout 5` returned exit 0 in 30.2 seconds without reaching its 75-second caller deadline; native status was stopped at 10:38:06.984 UTC. Service-owner thread `019f73f9-9810-7360-ae11-9a4068acf718` made one original registered `get_context` call at 10:38:23 UTC and retained its transport refusal. That is the owner's actual connection, not this task's independent connection. The original start at 10:38:36.178 UTC initially reported starting, then settled to running at 10:38:54.329 UTC. Complete 2,652-byte documentation and 10,133-byte overview were restored exactly. No second stop/start was used to fill the independent gap.

This thread's call began at 10:38:51 UTC, after start, and returned the complete documentation successfully. The first outgoing message wrongly called that result a refusal; the exact native response, incorrect report and immediate correction are retained together. Accept independent full restoration reading only, not stopped-window refusal. The [independent review](current-codex-native-lifecycle-independent-review-20261010.json) verifies all complete original receipts and their content/time boundaries without replaying lifecycle or tests.

The original writer reports four protected files, all 1,234 Lance files and other workloads preserved; current original workload metadata agrees. Private source/configuration carriers remain with their owner and are not re-read as this task's acceptance shortcut. The 1.65 GB recovery still has an unfinished source/vector-rollback consumer and is not released by a read-only restoration result. Keep live Hermes command/content/consent, actual task quality, remaining source coverage and the existing eight outcome groups open. Close this exact source/public-evidence batch before another independent operation.
