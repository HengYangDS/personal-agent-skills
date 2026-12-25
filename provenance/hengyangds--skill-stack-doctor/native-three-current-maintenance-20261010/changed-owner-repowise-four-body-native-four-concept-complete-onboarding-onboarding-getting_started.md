## Prerequisites

- **Git** with the `git-lfs` extension installed (see `CONTRIBUTING.md`).
- **Python 3.14.** `CONTRIBUTING.md` states the project requires `>=3.14,<3.15`, and PM provides the pinned interpreter. `website/docs/developer-guide/contributing.md` notes that the broader `>=3.11,<3.15` package metadata exists only so old updaters keep working. It does not support running the current code on older Python.
- **Node.js.** Use the PM pin, or a version accepted by the root `package.json` engines field: `^22.22.0 || ^24.11.0 || >=26.0.0`.
- **npm.** The root `package.json` engines field declares `<11.10.0 || >=11.17.0`.
- **Bash.** On Windows, run the test runner through Bash.
- **Windows only:** initialize the native C++ build environment for your architecture before building source dependencies.

## Install

PM drives the developer workflow. For preparation, dependency changes and leaving the environment, see `website/docs/reference/package-management.md` (section "Developer workflow"). Select a development `HERMES_HOME` before setup so experimental code does not migrate production data.

1. **Activate the checkout.** Run this from the repository root in each new shell. Activation provisions a fresh checkout and syncs stale Python dependencies. It does not install JS workspaces.

   ```bash
   source ./activate
   hermes --version
   ```

   For fish, use `source ./activate.fish`. For PowerShell, use `. .\activate.ps1`. Use `deactivate` to restore the previous shell environment.

2. **Optional: build an independent test and editor interpreter.** Run this from the repository root with the PM-prepared Python:

   ```bash
   python -m pm.build_env --source . --out .venv --group dev --group test
   ```

   To keep the environment outside the checkout, replace `.venv` with a fresh absolute path. Then set `HERMES_PYTHON` to that environment's interpreter, as described in `CONTRIBUTING.md`.

3. **Install the JS workspaces.** From the repository root, run `npm ci`. This covers the desktop, TUI, dashboard and shared JS workspaces. The website is installed and built separately:

   ```bash
   npm ci --prefix website
   npm run build:fast --prefix website
   ```

## Run

Once the checkout is activated, run `hermes` from inside the worktree:

```bash
hermes
```

Activation defines `hermes` as a shell function for this worktree only. Inside the worktree it hides any global `hermes` command or MSIX alias, and it refuses to run outside the worktree. To run a single command in the environment without activating a shell, use `scripts/run-in-hermes-env CMD...`.

For an isolated development instance, use a disposable `HERMES_HOME`. Configure it with `hermes setup` rather than copying production credentials into the checkout.

The main code entry points are:

- `hermes_cli/main.py`: CLI entry point, argument parsing and command dispatch.
- `cli.py`: the `HermesCLI` interactive orchestrator.
- `acp_adapter/__main__.py` and `acp_adapter/server.py`: the ACP adapter.
- `tui_gateway/server.py`: the TUI gateway server.
- `pm/cli.py`: the PM tooling.

## Test

**Python suite.** Use the canonical runner on every host:

```bash
scripts/run_tests.sh
scripts/run_tests.sh tests/agent/ -v
```

The runner behaves as follows:

- It clears credentials and isolates `HERMES_HOME`.
- It runs each test file in its own subprocess through `scripts/run_tests_parallel.py`.
- It finds the test environment automatically:
  - If the current environment is missing or stale, it re-executes itself under `scripts/run-in-hermes-env`.
  - Without activation, it accepts an explicit `HERMES_PYTHON`, but only if that interpreter has pytest installed.

**JS workspaces.** Run the relevant workspace checks for any JS change.

- From the repository root:

  ```bash
  npm run check
  ```

- From `tests-js`:

  ```bash
  npm run test
  npm run typecheck
  npm run lint
  ```

Native install/update E2E tests run only on disposable CI hosts, never against your live app.

## Success checks

- **Activation:** `hermes --version` completes after you activate the shell.
- **Python tests:** `scripts/run_tests.sh` prints these progress lines before it hands off to the per-file runner:
  - `▶ pre-compiling bytecode cache`
  - `▶ running per-file parallel test suite via run_tests_parallel.py`
  - `▶ launching test runner`
- **Root npm install:** the root `postinstall` script prints `✅ Node dependencies installed.`

## Troubleshooting

- **`python -m pm.build_env` fails on an existing `--out` directory.** The destination must not exist, even as an empty directory or symlink, and PM will not delete it for you. Stop any processes using it, then remove only that disposable environment. Do not use raw pip or uv commands to change a PM-built environment.
- **The test runner reports that no test interpreter with pytest is available.** The runner clears `PYTHONPATH`, so pytest must be installed in the interpreter's own environment. Fix this in one of two ways:
  - Build the environment with `--group test`.
  - Point `HERMES_PYTHON` at an interpreter that has pytest installed.