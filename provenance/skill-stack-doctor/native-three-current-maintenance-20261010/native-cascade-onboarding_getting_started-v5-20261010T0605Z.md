## Prerequisites

The development setup tables in `CONTRIBUTING.md` and `website/docs/developer-guide/contributing.md`, together with the root `package.json`, establish the following requirements:

- **Git**, with the `git-lfs` extension installed.
- **Python 3.14.** `CONTRIBUTING.md` states that the project requires `>=3.14,<3.15` and that PM provides the pinned interpreter. `website/docs/developer-guide/contributing.md` mentions broader `>=3.11,<3.15` package metadata, but says this range only keeps old updaters working. Use 3.14 for development.
- **Node.js and npm.** Use the PM pin or a version accepted by the root `package.json` engines. That file accepts Node `^22.22.0 || ^24.11.0 || >=26.0.0` and npm `<11.10.0 || >=11.17.0`.
- **Native build tools.** On Windows, initialize the native C++ build environment for your architecture before you build source dependencies. Native desktop dependencies can also require the platform build toolchain.

Choose a disposable development `HERMES_HOME` before setup so that experimental code does not migrate production data.

## Install

The documented path is the PM developer workflow. It is described in `website/docs/reference/package-management.md` and referenced from `CONTRIBUTING.md`. Cloning the repository is not covered here. Follow that file for the clone step.

1. **Activate the checkout.** Run this from the repository root in each new shell. Activation provisions a fresh checkout and syncs stale dependencies.

   Bash:

   ```bash
   source ./activate
   hermes --version
   ```

   fish:

   ```fish
   source ./activate.fish
   hermes --version
   ```

   PowerShell:

   ```powershell
   . .\activate.ps1
   hermes --version
   ```

   Activation defines `hermes` as a shell function for this worktree only. It does not install JS workspaces. Run `deactivate` to restore your previous shell environment.

2. **Optional: build an independent test and editor interpreter.** Run this from the repository root with the prepared Python:

   ```bash
   python -m pm.build_env --source . --out .venv --group dev --group test
   ```

3. **Install the JavaScript workspaces.** Run `npm ci` from the repository root for the desktop, TUI, dashboard and shared JS workspaces. The website is installed separately:

   ```bash
   npm ci --prefix website
   npm run build:fast --prefix website
   ```

The README's one-line installers set up an end-user installation, not a development checkout, so they are left out here.

## Run

After activation, start the checkout's CLI and configure it. The README lists both commands:

```bash
hermes setup
hermes
```

`hermes setup` runs the setup wizard. Use it on the isolated development home instead of copying production credentials into the checkout. `hermes` starts an interactive conversation.

The detected entry points are code locations, not commands:

- `hermes_cli/main.py`: CLI argument parsing and command dispatch.
- `cli.py`: the `HermesCLI` interactive orchestrator.
- `tui_gateway/server.py`
- `acp_adapter/__main__.py` and `acp_adapter/server.py`
- `pm/cli.py`

## Test

Use the canonical Python test runner on every host. On Windows, run it through Bash:

```bash
scripts/run_tests.sh
scripts/run_tests.sh tests/agent/ -v
```

The runner clears credentials and isolates `HERMES_HOME`. It runs each test file in its own subprocess through `scripts/run_tests_parallel.py`. If the environment is missing or stale, it re-executes itself under `scripts/run-in-hermes-env`.

Run the blocking lint checks that CI uses:

```bash
python scripts/check
```

For JS changes, the declared manifests provide these scripts:

- From the repository root: `npm run check`. This runs `check` across all workspaces.
- From `tests-js`: `npm run test`, `npm run typecheck`, `npm run lint` or `npm run check`.

## Success checks

- After activation, `hermes --version` runs this checkout's CLI. Outside the worktree, the `hermes` function refuses to run.
- When `scripts/run_tests.sh` reaches the hermetic launch, it prints `▶ running per-file parallel test suite via run_tests_parallel.py`. If no interpreter with pytest is available, it exits with an error that names `__HERMES_TEST_PYTHON` instead.
- `npm run build:fast --prefix website` completes without errors.

## Troubleshooting

- The output directory for `python -m pm.build_env` must not already exist, even as an empty directory or a symlink. PM never deletes an existing destination. Stop that environment's processes and remove only that disposable environment before you rebuild it. Do not change a PM-built environment with raw pip or uv commands.
- `scripts/run_tests.sh` clears `PYTHONPATH`, so pytest must be installed in the interpreter's own environment. If you are not using activation, set `HERMES_PYTHON` to an interpreter that has pytest.