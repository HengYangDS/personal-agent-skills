## Prerequisites

- **Git** with the `git-lfs` extension installed, as listed in `CONTRIBUTING.md`.
- **Python 3.14**. `CONTRIBUTING.md` states that the project requires `>=3.14,<3.15` and that PM provides the pinned interpreter. `website/docs/developer-guide/contributing.md` also notes broader `>=3.11,<3.15` package metadata, which exists to keep older updaters working. It does not mean the current runtime supports older Python versions.
- **Node.js** for the JavaScript workspaces. Use the PM pin or a version accepted by the root `package.json` engines: `^22.22.0 || ^24.11.0 || >=26.0.0`. The same manifest constrains npm to `<11.10.0 || >=11.17.0`.
- **A supported shell.** Activation scripts exist for Bash, fish and PowerShell.
- **On Windows**, initialize the native C++ build environment for your architecture before building source dependencies. On other platforms, native desktop dependencies can also require the platform build toolchain. Exact toolchain versions are not documented in the setup excerpts.

## Install

1. **Clone the repository and choose a development home.** Clone the repository and check out your branch. The exact clone commands are in `website/docs/reference/package-management.md`, in the "Developer workflow" section. Before you run the first PM command, select a separate, disposable `HERMES_HOME`. This keeps experimental code from migrating your production data.

2. **Activate the PM environment from the repository root.** Repeat this step in every new shell. Activation provisions a fresh checkout and syncs stale tools and Python dependencies.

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

   Run `deactivate` to restore the previous shell environment. Activation does not install the JS workspaces.

3. **Install the JavaScript workspaces.** From the repository root, run `npm ci`. This installs the desktop, TUI, dashboard and shared JS workspaces. The website is a separate project:

   ```bash
   npm ci --prefix website
   npm run build:fast --prefix website
   ```

4. **Optional: build an independent test and editor interpreter.** You need this only when activation is unavailable or you want an editor interpreter. Run it from the checkout using its prepared Python:

   ```bash
   python -m pm.build_env --source . --out .venv --group dev --group test
   ```

   If you place the environment outside the checkout, set `HERMES_PYTHON` to its interpreter, as described in `CONTRIBUTING.md`.

## Run

After activation, `hermes` is a shell function bound to this worktree. It hides any global `hermes` command and refuses to run outside the worktree. Configure your isolated development home with `hermes setup`, then start the interactive CLI with `hermes`. To run a single command in the environment without activating a shell, use `scripts/run-in-hermes-env CMD...`.

The detected entry points are listed below as code locations, not commands:

- `hermes_cli/main.py`: CLI entry point, argument parsing and command dispatch.
- `cli.py`: the `HermesCLI` interactive orchestrator.
- `acp_adapter/__main__.py` and `acp_adapter/server.py`: the ACP adapter.
- `tui_gateway/server.py`: the TUI gateway server.
- `pm/cli.py`: the PM package-management CLI.

The root `package.json` declares the `check` and `fix` scripts, which fan out to the workspaces:

```bash
npm run check
npm run fix
```

## Test

Use the canonical Python test runner on every host. On Windows, run it through Bash.

```bash
scripts/run_tests.sh
scripts/run_tests.sh tests/agent/ -v
```

The runner clears credentials and isolates `HERMES_HOME`. It runs each test file in its own subprocess through `scripts/run_tests_parallel.py`. If the environment is missing or stale, it re-executes itself under `scripts/run-in-hermes-env`.

For the root JS tests, run these from the `tests-js` directory. The scripts are declared in `tests-js/package.json`:

```bash
npm run test
npm run typecheck
npm run lint
npm run check
```

Before you open a PR, run the blocking lint lane locally with `python scripts/check`.

## Success checks

- After activation, `hermes --version` succeeds from the repository root. Outside the worktree, the `hermes` function refuses to run.
- `python -m pm.build_env ...` checks dependency consistency before it returns the new interpreter.
- `scripts/run_tests.sh` prints `▶ running per-file parallel test suite via run_tests_parallel.py` before it launches the suite. If it cannot find a test interpreter with pytest, it exits with an `error:` message instead.

## Troubleshooting

- `python -m pm.build_env` refuses to write to an output path that already exists, even an empty directory or a symlink. To regenerate the environment, stop its processes and remove only that disposable environment. Do not change a PM-built environment with raw pip or uv commands.
- The test runner clears `PYTHONPATH`, so pytest must be installed in the interpreter's own environment. When no local `.venv` or `venv` contains pytest, set `HERMES_PYTHON` explicitly.