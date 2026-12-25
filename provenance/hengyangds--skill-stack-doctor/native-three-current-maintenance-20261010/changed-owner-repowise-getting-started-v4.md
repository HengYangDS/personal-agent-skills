# Getting Started

This page gives the shortest documented path from a fresh clone to a working source checkout of `hermes-agent`. It covers activation, running the CLI from source, and running the test suites.

The canonical sources are `CONTRIBUTING.md` and the developer workflow in `website/docs/reference/package-management.md`. The end-user one-line installers in `README.md` produce an installed application, not a development checkout, so this page does not use them.

## Prerequisites

- **Git** with the `git-lfs` extension installed, as required by `CONTRIBUTING.md`.
- **Python 3.14.** PM, the project's dependency manager, provides the pinned interpreter. The two docs describe the version range differently:
  - `CONTRIBUTING.md` states that the project requires `>=3.14,<3.15`.
  - `website/docs/developer-guide/contributing.md` describes broader `>=3.11,<3.15` package metadata. It says that range exists only so old updaters keep working and does not mean current development supports older Python.

  Use 3.14.
- **Node.js and npm.** Use the PM pin or a version accepted by the root `package.json` engines:
  - Node: `^22.22.0 || ^24.11.0 || >=26.0.0`
  - npm: `<11.10.0 || >=11.17.0`
- **A native compiler toolchain** for dependencies that lack compatible wheels. On Windows, initialize the native C++ build environment before building source dependencies. On Windows ARM64, PM prepares these tools itself.

## Install

1. **Clone the repository and select your branch.** Do this before preparing any dependencies.

   ```bash
   git clone https://github.com/NousResearch/hermes-agent.git
   cd hermes-agent
   ```

2. **Optionally select a separate development data home.** Do this before the first PM command so experimental code does not migrate production data. Run it in Bash from the repository root, and reuse the same values whenever you return to this checkout.

   ```bash
   export HERMES_HOME="$HOME/hermes-dev-data"
   export HERMES_RUNTIME_DIR="$HERMES_HOME/tools"
   ```

3. **Activate the checkout.** Run this from the repository root in every new shell. Activation provisions tools and syncs Python dependencies through PM. It does not install the JS workspaces.

   ```bash
   source ./activate
   ```

   For fish, use `source ./activate.fish`. For PowerShell, use `. .\activate.ps1`. Run `deactivate` to restore the previous shell environment.

4. **Install the JS workspaces.** From the repository root, run `npm ci`. This covers the desktop, TUI, dashboard, and shared workspaces. The website is installed separately:

   ```bash
   npm ci --prefix website
   npm run build:fast --prefix website
   ```

## Run

After activation, `hermes` is a shell function bound to this worktree. It hides any globally installed `hermes` command and refuses to run outside the worktree. The documented source-tree commands are:

```bash
hermes setup
hermes
hermes --tui
python -m pm.cli status
```

`hermes setup` configures the selected development home. `hermes` starts the interactive CLI, and `hermes --tui` starts the TUI. After editing source files, restart the affected CLI, gateway, or backend process.

The code locations behind these surfaces include:

- `hermes_cli/main.py`: the documented entry point for argument parsing and command dispatch.
- `cli.py`: the interactive CLI orchestrator.
- `acp_adapter/__main__.py` and `acp_adapter/server.py`: the ACP adapter.
- `tui_gateway/server.py`: the TUI gateway server.
- `pm/cli.py`: the PM command-line interface.

To run a single command in the environment without activating a shell, prefix it with `scripts/run-in-hermes-env`.

## Test

Use the canonical runner on every host. On Windows, run it through Bash.

```bash
scripts/run_tests.sh
scripts/run_tests.sh tests/agent/ -v
```

The runner re-executes itself under `scripts/run-in-hermes-env` when the environment is missing or stale. It also clears credentials, isolates `HERMES_HOME`, and runs each test file in its own subprocess through `scripts/run_tests_parallel.py`.

In environments where activation is unavailable, you have two options. You can supply `HERMES_PYTHON` pointing at an interpreter that has pytest installed. Alternatively, build an independent test interpreter; the output path must not already exist:

```bash
python -m pm.build_env --source . --out .venv --group dev --group test
```

Before opening a PR, run the blocking lint lane with `python scripts/check`.

For JS changes, the declared manifest scripts are available:

- From the repository root: `npm run check` and `npm run fix`.
- From `tests-js`: `npm run test`, `npm run typecheck`, `npm run lint`, and `npm run check`.

## Success checks

- **Activation works.** `hermes --version` succeeds inside the activated checkout.
- **The interpreter and source resolve correctly.** Run these checks:

  ```bash
  python -c "import sys, pm; print(sys.executable); print(pm.__file__)"
  python -c "import httpx; print(httpx.__file__)"
  node --version
  npm --version
  ```

  `python` must resolve to the PM store interpreter, and `pm.__file__` must point into this checkout.
- **The test runner starts.** `scripts/run_tests.sh` prints `▶ running per-file parallel test suite via run_tests_parallel.py`, then `▶ launching test runner`.
- **Root npm install completes.** The root `postinstall` script prints `✅ Node dependencies installed. Run: python run_agent.py --help`. That message is static text inside `package.json`. The contributor docs direct you to the `hermes` function instead.

## Troubleshooting

- **A missing import after activation.** If an import fails even though `source ./activate` returned successfully, setup or dependency selection needs attention. Re-source the activation script, or run `python -m pm.cli install` and then reactivate.
- **PowerShell activation has no effect.** PowerShell requires dot-sourcing (`. .\activate.ps1`). Running `.\activate.ps1` without the leading dot does not provide the same session scope.