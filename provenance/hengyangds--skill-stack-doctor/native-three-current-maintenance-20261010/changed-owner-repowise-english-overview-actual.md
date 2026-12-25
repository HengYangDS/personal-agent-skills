## Project Summary

Hermes Agent is a self-improving AI agent runtime. It takes user messages from a terminal UI, a desktop app, a browser dashboard or messaging platforms, and runs each through an LLM agent loop that calls tools and MCP servers on one of several terminal backends. The results are streamed replies, persisted sessions, and accumulated skills and memory that shape later conversations. It is built by Nous Research for individuals and operators who want one agent available across devices and chat apps. That agent can run on a laptop, a small VPS, a GPU cluster or serverless sandboxes, and it works with any model provider, including Nous Portal.

The repository combines several distinct kinds of state that an onboarding developer should keep apart:

- **Configuration and profiles** determine which provider, toolsets and platforms a given agent identity uses.
- **The session store** (`state.db`) records conversations so that the agent can search them and resume them across surfaces.
- **Skills and memory** form what the README calls the *closed learning loop*. Skills are procedural knowledge that the agent creates and refines. Memory is curated knowledge about the user and the work, extended by pluggable memory providers.
- **The tool surface** covers built-in toolsets, MCP servers discovered at startup, and terminal backends. Together these define what the agent can actually do on a given turn.

## System map

Users reach the Python engine through the terminal UI, desktop app or web dashboard, which share TypeScript client code, while the CLI and engine depend on PM for provisioning. 6 more parts are not shown. Only the strongest links are drawn.

```mermaid
flowchart TB
  subgraph tier_actor["Who uses it"]
    direction LR
    n_actor_user(["<b>User</b><br/><small>chats with the agent</small>"]):::actor
    n_actor_api(["<b>External API client</b><br/><small>calls engine entry points</small>"]):::actor
  end
  subgraph tier_surface["Ways in"]
    direction LR
    n_apps_desktop["<b>Hermes Desktop app</b><br/><small>Electron chat and settings UI</small>"]:::surface
    n_ui_tui["<b>Terminal UI</b><br/><small>interactive terminal chat client</small>"]:::surface
    n_web["<b>Web dashboard</b><br/><small>browser management and chat</small>"]:::surface
  end
  subgraph tier_service["Server"]
    direction LR
    n_root["<b>Agent engine</b><br/><small>agent loop, tools, gateways</small>"]:::service
    n_hermes_cli["<b>Hermes CLI</b><br/><small>commands, config, dashboard backend</small>"]:::service
  end
  subgraph tier_engine["Engine"]
    direction LR
    n_ui_tui_packages_hermes_ink["<b>Ink renderer</b><br/><small>renders terminal UI components</small>"]:::engine
    n_hermes_cli_subcommands["<b>Subcommand parsers</b><br/><small>defines hermes command verbs</small>"]:::engine
    n_pm["<b>PM runtime</b><br/><small>provisions Python and Node dependencies</small>"]:::engine
    n_apps_shared["<b>Shared TS library</b><br/><small>JSON-RPC client, shared types</small>"]:::engine
  end
  n_actor_user -->|"types into"| n_ui_tui
  n_actor_user -->|"browses"| n_web
  n_actor_api -->|"calls"| n_root
  n_apps_desktop -->|"sends requests"| n_root
  n_apps_desktop -->|"calls REST"| n_hermes_cli
  n_web -->|"calls REST"| n_hermes_cli
  n_hermes_cli ==>|"drives"| n_root
  n_apps_desktop -->|"imports"| n_apps_shared
  n_hermes_cli -->|"provisions via"| n_pm
  n_root -->|"uses"| n_pm
  n_ui_tui -->|"renders with"| n_ui_tui_packages_hermes_ink
  n_hermes_cli -->|"parses with"| n_hermes_cli_subcommands
  n_ui_tui -->|"imports"| n_apps_shared
  n_web -->|"imports"| n_apps_shared
  n_hermes_cli_subcommands -->|"references"| n_root
  n_root -->|"imports"| n_apps_desktop
  click n_apps_desktop "?page=module_page%3Aapps%2Fdesktop" "Open the Hermes Desktop app page"
  click n_ui_tui "?page=module_page%3Aui-tui" "Open the Terminal UI page"
  click n_web "?page=module_page%3Aweb" "Open the Web dashboard page"
  click n_root "?page=module_page%3Aagent" "Open the Agent engine page"
  click n_hermes_cli "?page=module_page%3Ahermes_cli" "Open the Hermes CLI page"
  click n_ui_tui_packages_hermes_ink "?page=module_page%3Aui-tui%2Fpackages%2Fhermes-ink" "Open the Ink renderer page"
  click n_hermes_cli_subcommands "?page=module_page%3Ahermes_cli%2Fsubcommands" "Open the Subcommand parsers page"
  click n_pm "?page=module_page%3Apm" "Open the PM runtime page"
  click n_apps_shared "?page=module_page%3Aapps" "Open the Shared TS library page"
  classDef actor stroke-dasharray:4 4
  classDef surface stroke-width:2px
  classDef service stroke-width:2px
  classDef engine stroke-width:1px
```

## Architecture

The Python repository root is the engine. It holds the agent loop (`run_agent.py` and `agent/`), the tool implementations, the messaging gateway's platform adapters, the ACP adapter, and the TUI gateway server. Most of the import weight sits in a small shared core made up of `hermes_constants.py` and `hermes_cli/config.py`, and almost every runtime path reads both.

`hermes_cli` owns the `hermes` command. This covers configuration, setup, the dashboard backend, MCP startup, the local runtime, and the OpenAI-compatible `hermes proxy`. It delegates argument parsing to **subcommands**, which holds one parser module per verb such as `gateway`, `auth` or `backup`. `hermes_cli` imports the root engine across more than fifteen hundred file pairs, and parts of the root import back into it, for example when `tui_gateway` relies on `hermes_cli.mcp_startup`. Many of the 37 circular dependencies come from this mutual reliance between the CLI and the engine. In practice, the two should be treated as one Python product rather than as layered packages. **hermes-pm-runtime** (`pm`) is the package-manager runtime that both of them import. It provisions Python, Node and native dependencies through `uv` for installs and updates. **@hermes/bootstrap-installer** is the separate Rust/TypeScript installer that gets a machine onto that path in the first place.

The surfaces reach the engine over different transports, and these transports should not be confused with one another:

- **hermes-tui** (`ui-tui`) is the Ink-based terminal UI, rendered with **@hermes/ink**, the project's own Ink package. It launches the TUI gateway and exchanges newline-delimited JSON-RPC with it over stdio, as `tui_gateway/entry.py` shows.
- **hermes** (`apps/desktop`) is the Electron application known as Hermes Desktop. It uses a `JsonRpcGatewayClient` for the gateway and sends REST calls through the Electron main process, which can route them by profile and connection to local or remote backends.
- **web** is the browser dashboard. It calls HTTP routes served from `hermes_cli`.
- **The messaging gateway** (`hermes gateway`) is a separate long-running process. Its platform adapters connect Telegram, Discord, Slack, WhatsApp, Signal and other platforms to the same agent loop. One host gateway multiplexes all profiles.
- **The ACP adapter and the proxy** are further entry points. They serve editor clients and OpenAI-compatible HTTP clients respectively.

**@hermes/shared** (`apps/shared`) is the TypeScript layer that the desktop app, the TUI and the dashboard have in common. It holds the JSON-RPC client, billing types and catalog-install logic. **plugin-catalog** is a declarative YAML catalog of installable extensions. **@hermes/root-tests** holds the cross-package JavaScript tests. **scripts** contains helper programs for the Google Workspace skill.

Two paths should be kept apart. The *maintenance path* consists of the installer, PM, `hermes setup`, `hermes update`, and the agent's own writes to skills, memory and sessions. The *use path* is a turn: a surface submits a prompt, a gateway dispatches it, the agent builds its tool list after a bounded wait for MCP discovery, calls the model, runs tools, and streams events back. Every surface reads the same profile configuration and session store, which is why a conversation can continue across surfaces.

## Key concepts

- **Learning loop.** The agent creates skills after complex tasks, improves them during use, nudges itself to persist memory, and recalls past sessions through FTS5 search with LLM summarisation.
- **Skills.** These are procedural memory compatible with the agentskills.io standard. They can be browsed with `/skills` or invoked as `/<skill-name>` from any surface.
- **Profiles.** A profile is a named agent home with its own configuration, skills, MCP servers and platform credentials. A profile belongs to exactly one gateway, and one host gateway serves all profiles.
- **Gateway.** This term covers two different things. The messaging gateway is the process that bridges chat platforms. The TUI gateway is the JSON-RPC server behind the terminal and desktop interfaces.
- **Toolsets and terminal backends.** Toolsets are named groups of tools that can be enabled per profile. Terminal backends (local, Docker, SSH, Singularity, Modal, Daytona and Vercel Sandbox) decide where commands actually run.
- **MCP discovery.** Configured MCP servers are discovered in the background for each profile home, and their tools are snapshotted when the agent is built.
- **PM.** This is the project's package-management runtime. It owns the dependency installation for Python, Node and the bundled tools.

## Packages

| Package | Path | Files | Languages |
|---|---|---|---|
| hermes | `apps/desktop` | 3753 | typescript |
| hermes_cli | `hermes_cli` | 614 | python |
| plugin-catalog | `plugin-catalog` | 493 | yaml |
| hermes-tui | `ui-tui` | 375 | typescript |
| web | `web` | 230 | typescript |
| @hermes/ink | `ui-tui/packages/hermes-ink` | 164 | typescript |
| subcommands | `hermes_cli/subcommands` | 64 | python |
| hermes-pm-runtime | `pm` | 56 | python |
| @hermes/shared | `apps/shared` | 43 | typescript |
| @hermes/root-tests | `tests-js` | 42 | typescript, javascript |
| @hermes/bootstrap-installer | `apps/bootstrap-installer` | 36 | typescript, rust, json |
| scripts | `skills/productivity/google-workspace/scripts` | 4 | python |

