## What this system does in one sentence

`hermes-agent` is a CLI-launched agent runtime. Its entry points are `cli.py`, `hermes_cli/main.py`, `pm/cli.py` and the ACP adapter in `acp_adapter/__main__.py` and `acp_adapter/server.py`. Around the agent loop it runs tool backends, such as computer use through `cua-driver`, and plugin hooks, such as Langfuse observability.

## A walk through one example

> **Scope note:** No excerpt here connects a CLI entry point (`cli.py`, `hermes_cli/main.py`) to the flows below. Those entry points sit at the top of the system, but this page does not trace their dispatch. The walk follows the highest-ranked detected flow: the computer-use backend start path. This is one subsystem stage, not the full lifecycle of a CLI run.

### Phase 1 — The backend decides where the driver runs

`tools/computer_use/cua_backend.py::CuaDriverBackend::start` first calls `sandbox_mcp_invocation()`:

- **Non-`None` result:** the driver runs inside the terminal backend's sandbox. The method treats the runtime contract as `{"ready": True}`.
- **`None` result, no override:** if `HERMES_CUA_DRIVER_CMD` is not set, it calls `pm.ensure("cua-driver")`.
- **`None` result, either way:** it then reads `cua_driver_runtime_contract_status()`.

If the contract is not ready, the method raises a `RuntimeError`. The message points the user to the override variable or to `hermes computer-use install`.

### Phase 2 — Sandbox placement is checked

`tools/computer_use/cua_backend.py::sandbox_mcp_invocation` checks the Bot Desktop placement and returns early in two cases:

- If `tool_placement()` is GATEWAY, it returns `None`.
- Otherwise it calls `tools/bot_desktop/runtime.py::published_env`. If no `DISPLAY` is published, it raises.

It also raises if no sandbox environment exists. On success it builds the `cua-driver mcp` invocation through `sandbox_host.cua_mcp_invocation`, with telemetry disabled. It then calls `touch_activity()` and returns the command plus a minimal `PATH` environment.

### Phase 3 — Desktop liveness is read from files and process identity

`published_env` reads files only, and does not load config. It has three cases:

1. If a sandbox marker exists, it delegates to `_sandbox_published_env()`.
2. If there is no marker and `_launcher_pid()` is `None`, it returns `{}`.
3. Otherwise it parses `key=value` lines from the state directory's `env` file.

`tools/bot_desktop/runtime.py::_launcher_pid` reads `launcher.pid` as `"<pid> <create_time>"`. It returns the pid only when the recorded creation time matches the process's actual creation time and `_pid_alive(pid)` holds. `tools/bot_desktop/runtime.py::_pid_alive` treats a zombie process as dead.

Two other symbols are on the same detected path:

- `tools/bot_desktop/runtime.py::status` reports desktop state. It routes to `_sandbox_status` when placement is TERMINAL or a sandbox marker exists. Otherwise it combines `_launcher_pid()` and `published_env()` to compute `running`.
- `tools/bot_desktop/runtime.py::_sandbox_status` reports missing sandbox binaries as a blocker and names the sandbox image to use. For Docker, it may offer an image switch.

No excerpt shows which caller invokes `status`.

### Phase 4 — The MCP SDK is ensured and the session starts with rollback

Back in CuaDriverBackend::start, the method calls `ensure_import("computer-use")` and refreshes the import caches. Inside a `contextlib.ExitStack`, it does three things:

1. If an embedded daemon is configured, it registers that daemon's `stop` as a rollback and calls the daemon's `start()`.
2. It calls `self._session.start()`.
3. It calls `pop_all()` on the rollback stack.

After that, it makes best-effort calls that degrade instead of failing:

- `start_session`, to declare this run's identity.
- `set_config(max_image_dimension)`, when a maximum dimension is configured.
- Disabling the agent cursor, when no-overlay is requested.

### Phase 5 — The embedded daemon spawns and waits for its socket

`tools/computer_use/cua_backend_daemon.py::_EmbeddedCuaDaemon::start` returns immediately if the daemon is already running. Otherwise it proceeds in steps:

1. It resolves the driver command, or raises with an install hint.
2. It resolves the MCP invocation and builds a sanitized environment.
3. It spawns the daemon with `subprocess.Popen`. Stdin and stdout are discarded; stderr is piped.
4. It starts a daemon thread named `hermes-cua-daemon-stderr` to drain stderr.
5. It polls until its startup deadline. On each poll it fails if the process exited early (on macOS, only a non-zero exit counts), and it marks itself running once `_socket_ready(env)` is true.
6. If the deadline passes, it calls `stop()` and reports a startup timeout.

### Side trace — observability hooks resolve credentials through the profile scope

A second detected flow passes through a different stage. `plugins/observability/langfuse/__init__.py::on_post_llm_call` closes the open generation for one LLM call. When the response has no tool calls and has content, it calls `_finish_trace`.

`on_api_request_error` marks the generation as `ERROR`. It calls `_finish_trace` only when `retryable is False`.

`_finish_trace` obtains the client through `_get_langfuse`. On the first build, `_get_langfuse` serializes construction through `_settle_client` and `_build_client`. `_build_client` reads every credential through `_secret`, which calls `agent/secret_scope.py::get_secret`.

`get_secret` resolves the value depending on whether a profile secret scope is bound:

- **Scope bound, key missing:** it consults `serves_routed_profile()`. It returns the default when that is true, and otherwise falls back to `os.environ`.
- **No scope, multiplexing on:** it raises `UnscopedSecretError` rather than read another profile's environment.

## Why it's shaped this way

For a CLI-launched agent, heavy or optional capabilities are acquired lazily, at the moment a tool starts, instead of at process launch. CuaDriverBackend::start ensures the driver binary and the MCP SDK on demand. It also wraps the daemon start in a rollback so a failed start does not leave a private daemon behind. Liveness checks such as `published_env`, `_launcher_pid` and `_pid_alive` rely on file reads and process identity, which keeps them cheap and safe to call from many env builders. The Langfuse path shows the same pattern for cross-cutting concerns: plugins fail open, while credential reads go through `agent/secret_scope.py` so per-profile isolation fails closed.

## Where to read next

- `tools/computer_use/cua_backend.py` — where sandbox versus host placement, lazy installs and the rollback-guarded session start come together.
- `tools/computer_use/cua_backend_daemon.py` — the subprocess spawn, stderr drain and socket-readiness loop for the embedded `cua-driver`.
- `tools/bot_desktop/runtime.py` — file- and pid-based desktop liveness (`published_env`, `_launcher_pid`, `status`) used by browser and driver env builders.
- `agent/secret_scope.py` — the profile-scoped credential boundary that plugins such as `plugins/observability/langfuse/__init__.py` depend on.