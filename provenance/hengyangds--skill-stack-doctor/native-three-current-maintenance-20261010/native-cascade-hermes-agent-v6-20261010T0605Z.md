## Project Summary

Hermes Agent is a self-improving personal AI agent. It takes user messages from a terminal, desktop, web dashboard or messaging surface and routes each turn through a Python agent core. That core calls a chosen model provider and executes tools, MCP servers and terminal backends. It persists sessions, memories and skills, then returns streamed replies to the surface that started the conversation. Nous Research builds it for individuals who want one agent that runs on a laptop, a $5 VPS or serverless infrastructure. Users can reach it from the `hermes` terminal UI, Hermes Desktop, or through the messaging gateway on Telegram, Discord, Slack, WhatsApp, Signal and Email.

What distinguishes Hermes is what the README calls a closed learning loop, built from several kinds of retained knowledge that each do a different job:

- **Skills** are procedural memory. The agent creates them after complex tasks and improves them during use.
- **Agent-curated memory** holds persistent facts, and periodic nudges prompt the agent to save them.
- **Session search** uses FTS5 with LLM summarisation to recall past conversations.
- **Honcho dialectic user modelling** builds a gradually deepening picture of the user across sessions.

The README also describes scheduled automations, subagent delegation and trajectory generation for research. These use the same agent core and do not form separate products.

## System map

Users reach the Python agent runtime through the terminal UI, web dashboard or desktop app, which share a client library and call the CLI backend and runtime, while PM supplies the managed environment underneath. 6 more parts are not shown. Only the strongest links are drawn.

```mermaid
flowchart TB
  subgraph tier_actor["Who uses it"]
    direction LR
    n_actor_user(["<b>User</b><br/><small>chats with the agent</small>"]):::actor
    n_actor_api(["<b>API client</b><br/><small>calls runtime entry points</small>"]):::actor
  end
  subgraph tier_surface["Ways in"]
    direction LR
    n_apps_desktop["<b>Hermes Desktop</b><br/><small>Electron app for agent sessions</small>"]:::surface
    n_ui_tui["<b>Terminal UI</b><br/><small>interactive terminal chat surface</small>"]:::surface
    n_web["<b>Web dashboard</b><br/><small>browser settings and chat</small>"]:::surface
  end
  subgraph tier_service["Server"]
    direction LR
    n_root["<b>Agent runtime</b><br/><small>agent loop, tools, gateways</small>"]:::service
    n_hermes_cli["<b>Hermes CLI backend</b><br/><small>commands, config, dashboard API</small>"]:::service
  end
  subgraph tier_engine["Engine"]
    direction LR
    n_ui_tui_packages_hermes_ink["<b>Ink renderer</b><br/><small>renders terminal UI components</small>"]:::engine
    n_hermes_cli_subcommands["<b>CLI subcommands</b><br/><small>parsers for hermes verbs</small>"]:::engine
    n_pm["<b>PM environment manager</b><br/><small>installs and manages runtimes</small>"]:::engine
    n_apps_shared["<b>Shared client library</b><br/><small>JSON-RPC client, shared types</small>"]:::engine
  end
  n_actor_user -->|"types into"| n_ui_tui
  n_actor_user -->|"opens"| n_web
  n_actor_api -->|"calls"| n_root
  n_apps_desktop -->|"requests"| n_root
  n_apps_desktop -->|"requests"| n_hermes_cli
  n_web -->|"requests"| n_hermes_cli
  n_hermes_cli ==>|"imports"| n_root
  n_apps_desktop -->|"uses"| n_apps_shared
  n_hermes_cli -->|"uses"| n_pm
  n_root -->|"uses"| n_pm
  n_ui_tui -->|"renders with"| n_ui_tui_packages_hermes_ink
  n_hermes_cli -->|"registers"| n_hermes_cli_subcommands
  n_ui_tui -->|"uses"| n_apps_shared
  n_web -->|"uses"| n_apps_shared
  n_hermes_cli_subcommands -->|"imports"| n_root
  n_root -->|"imports"| n_apps_desktop
  click n_apps_desktop "?page=module_page%3Aapps%2Fdesktop" "Open the Hermes Desktop page"
  click n_ui_tui "?page=module_page%3Aui-tui" "Open the Terminal UI page"
  click n_web "?page=module_page%3Aweb" "Open the Web dashboard page"
  click n_root "?page=module_page%3Aagent" "Open the Agent runtime page"
  click n_hermes_cli "?page=module_page%3Ahermes_cli" "Open the Hermes CLI backend page"
  click n_ui_tui_packages_hermes_ink "?page=module_page%3Aui-tui%2Fpackages%2Fhermes-ink" "Open the Ink renderer page"
  click n_hermes_cli_subcommands "?page=module_page%3Ahermes_cli%2Fsubcommands" "Open the CLI subcommands page"
  click n_pm "?page=module_page%3Apm" "Open the PM environment manager page"
  click n_apps_shared "?page=module_page%3Aapps" "Open the Shared client library page"
  classDef actor stroke-dasharray:4 4
  classDef surface stroke-width:2px
  classDef service stroke-width:2px
  classDef engine stroke-width:1px
```

## Architecture

The Python agent and gateway runtime sits at the repository root. It holds the agent loop, the tools and terminal environments, the messaging gateway and its platform adapters, the ACP adapter and the TUI gateway. The import graph points here, and both of the following depend on it heavily:

- **`hermes_cli`** owns the `hermes` command, configuration, the dashboard backend, the local runtime bootstrap and the OpenAI-compatible OAuth proxy.
- **`subcommands`** holds the argparse builders for `hermes` verbs such as `gateway` and `proxy`, and it calls back into the runtime.

The most-depended-upon modules show where the weight sits: a shared constants module and the CLI configuration module on the Python side, and the shared TypeScript package index on the client side.

The client side consists of several TypeScript packages:

- **`hermes-tui`** is the Ink-based terminal UI.
- **`@hermes/ink`** is the rendering engine that the terminal UI is built on.
- **`web`** is the browser dashboard.
- **`hermes`** (`apps/desktop`) is the Electron Hermes Desktop app.
- **`@hermes/shared`** is the common client library. It provides the `JsonRpcGatewayClient` together with billing, catalog and ANSI helpers.
- **`@hermes/bootstrap-installer`** is the native installer.
- **`@hermes/root-tests`** holds the cross-package JavaScript tests.

Three further packages support the system:

- **`hermes-pm-runtime`** is PM, the environment manager. The installer delegates Python, Node.js, ripgrep and FFmpeg setup to it, and both the CLI and the runtime import it.
- **`plugin-catalog`** is declarative YAML catalog data.
- **`scripts`** contains helper scripts for the Google Workspace skill.

These surfaces reach the agent through separate transports, which should not be treated as one channel:

- **TUI gateway over stdio.** `tui_gateway/entry.py` treats stdin and stdout as a JSON-RPC channel from the Node terminal UI. Before it reads requests, it emits a `gateway.ready` event, starts MCP discovery in the background and arms orphan sweeps. If a write to stdout fails, the process logs the exit reason and exits.
- **REST from Desktop and the dashboard.** Desktop sends REST requests through the `hermesApi` bridge, scoped by profile and registry connection. It also holds a JSON-RPC gateway session through `HermesGateway`. Prompt submission is acknowledged separately from turn completion, which arrives later as stream events.
- **Messaging gateway.** The messaging gateway is a long-running process, managed with `hermes gateway`, that multiplexes every profile on a host.
- **Other entry points.** The ACP server and the proxy have entry points of their own.

The system has two kinds of path:

- **Maintenance path.** This builds and updates durable state: installation and PM environments, gateway service installation, MCP discovery, and the learning loop's writes to skills, memory and each gateway's `state.db`.
- **Use path.** A surface submits a turn, the core runs model and tool rounds, and the results stream back. Because a registered remote gateway owns its own `state.db`, Desktop pins session reads to the connection that owns the session.

The analysis found 37 circular dependencies. They are concentrated in the tightly coupled Python core. There is also a small number of root-to-desktop imports running against the main direction of dependency.

## Key concepts

- **Learning loop:** This is the agent's cycle of creating skills, persisting memories and recalling past sessions. Through it, behaviour improves across conversations without any code changes.
- **Skills:** These are reusable procedures stored in the profile's Hermes home. The user can invoke them as `/<skill-name>`, and they are shareable through the Skills Hub and the agentskills.io standard.
- **Profiles:** A profile is an isolated Hermes home with its own configuration, skills and MCP servers. A shared backend serves several profiles, so REST calls carry profile and connection scope.
- **Gateway:** This is the single process per host that bridges messaging platforms to the agent. It is distinct from the TUI gateway, which serves terminal and desktop clients over JSON-RPC.
- **Toolsets and terminal backends:** Toolsets are configurable groups of tools, extended by MCP servers. Commands run on local, Docker, SSH, Singularity, Modal, Daytona or Vercel Sandbox backends.
- **Nous Portal and the Tool Gateway:** A single subscription provides models and hosted tools such as web search, image generation, TTS and a cloud browser. Users can still bring their own key for each tool.
- **PM:** This is the repository's own package and environment manager. It owns runtime installation and dependency changes.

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

