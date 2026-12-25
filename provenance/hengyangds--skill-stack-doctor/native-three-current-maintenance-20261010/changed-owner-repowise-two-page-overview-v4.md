## Project Summary

Hermes Agent 是 Nous Research 开发的自我改进型 AI agent 运行时。它接收用户的对话输入，来源包括终端 TUI、Electron 桌面端、Web dashboard，以及经由 gateway 接入的 Telegram、Discord、Slack、WhatsApp、Signal、Email 等消息平台。每次输入进入 agent 回合（agent turn）：调用任意 model provider，执行 toolsets 与 terminal backends 中的工具，并经审批流程（approval）把敏感操作交给人确认。回合的产出有三类：流式回复与工具结果；持久化的 sessions、memories 和 skills；按 cron 定时投递到各平台的自动化任务。它面向两类人：希望 agent 常驻 VPS、云端或 serverless 环境并从任意终端或聊天应用与之对话的个人用户，以及需要批量生成和压缩 trajectory 的研究者。

仓库把几种不同性质的"知识"组合进同一个 learning loop，各自回答不同的问题：
- **memory**：agent 主动整理的事实与用户偏好，回答"我该记住什么"。
- **skills**：从复杂任务中自动提炼、并在使用中持续改进的 procedural memory，回答"这件事该怎么做"。
- **session search**：基于 FTS5 并由 LLM 摘要的跨会话检索，回答"以前谈过什么"。
- **user modeling**：用 Honcho 做 dialectic 建模，回答"这个人是谁"。

这四者互不替代，也不会被合并成一个统一的分数。

## System map

用户经 TUI、Web 或桌面端发起对话，前端通过共享协议层连接 CLI 与 agent 核心，核心执行回合并依赖 PM 管理运行环境。 6 more parts are not shown. Only the strongest links are drawn.

```mermaid
flowchart TB
  subgraph tier_actor["Who uses it"]
    direction LR
    n_actor_user(["<b>User</b><br/><small>chats with the agent</small>"]):::actor
    n_actor_api(["<b>API or ACP client</b><br/><small>drives the agent programmatically</small>"]):::actor
  end
  subgraph tier_surface["Ways in"]
    direction LR
    n_apps_desktop["<b>Desktop app</b><br/><small>Electron chat and settings UI</small>"]:::surface
    n_ui_tui["<b>Terminal UI</b><br/><small>interactive terminal chat client</small>"]:::surface
    n_web["<b>Web dashboard</b><br/><small>browser chat and configuration</small>"]:::surface
  end
  subgraph tier_service["Server"]
    direction LR
    n_root["<b>Agent core</b><br/><small>runs turns, tools, gateway</small>"]:::service
    n_hermes_cli["<b>Hermes CLI</b><br/><small>launcher, config, dashboard API</small>"]:::service
  end
  subgraph tier_engine["Engine"]
    direction LR
    n_ui_tui_packages_hermes_ink["<b>Ink renderer</b><br/><small>renders terminal UI components</small>"]:::engine
    n_hermes_cli_subcommands["<b>CLI subcommands</b><br/><small>implements individual hermes commands</small>"]:::engine
    n_pm["<b>PM runtime</b><br/><small>manages Python environments, dependencies</small>"]:::engine
    n_apps_shared["<b>Shared protocol layer</b><br/><small>JSON-RPC client, events, types</small>"]:::engine
  end
  n_actor_user -->|"types into"| n_ui_tui
  n_actor_user -->|"opens"| n_web
  n_actor_api -->|"calls"| n_root
  n_apps_desktop -->|"requests"| n_root
  n_apps_desktop -->|"requests"| n_hermes_cli
  n_web -->|"requests"| n_hermes_cli
  n_hermes_cli ==>|"starts"| n_root
  n_apps_desktop -->|"uses"| n_apps_shared
  n_hermes_cli -->|"provisions via"| n_pm
  n_root -->|"resolves via"| n_pm
  n_ui_tui -->|"renders with"| n_ui_tui_packages_hermes_ink
  n_hermes_cli -->|"dispatches"| n_hermes_cli_subcommands
  n_ui_tui -->|"uses"| n_apps_shared
  n_web -->|"uses"| n_apps_shared
  n_hermes_cli_subcommands -->|"invokes"| n_root
  n_root -->|"references"| n_apps_desktop
  click n_apps_desktop "?page=module_page%3Aapps%2Fdesktop" "Open the Desktop app page"
  click n_ui_tui "?page=module_page%3Aui-tui" "Open the Terminal UI page"
  click n_web "?page=module_page%3Aweb" "Open the Web dashboard page"
  click n_root "?page=module_page%3Aagent" "Open the Agent core page"
  click n_hermes_cli "?page=module_page%3Ahermes_cli" "Open the Hermes CLI page"
  click n_ui_tui_packages_hermes_ink "?page=module_page%3Aui-tui%2Fpackages%2Fhermes-ink" "Open the Ink renderer page"
  click n_hermes_cli_subcommands "?page=module_page%3Ahermes_cli%2Fsubcommands" "Open the CLI subcommands page"
  click n_pm "?page=module_page%3Apm" "Open the PM runtime page"
  click n_apps_shared "?page=module_page%3Aapps" "Open the Shared protocol layer page"
  classDef actor stroke-dasharray:4 4
  classDef surface stroke-width:2px
  classDef service stroke-width:2px
  classDef engine stroke-width:1px
```

## Architecture

工作负载集中在仓库根部的 Python 主体 `hermes-agent`，包括 agent loop、memory provider、gateway 平台适配器、tools（含 computer use 守护进程）、ACP adapter，以及 `tui_gateway/server.py` 这一 JSON-RPC gateway 服务端。被依赖最多的是 `hermes_constants.py` 和 `hermes_cli/config.py`：常量与配置是全仓库共享的地基，修改它们的影响面最大。

各 package 的职责如下：
- **hermes_cli**：`hermes` 命令的启动器与运维中枢，负责配置、安装修复、更新、proxy、observability，并为桌面端和 Web 提供 dashboard REST 路由。
- **subcommands**：承载 `hermes model`、`hermes gateway`、`hermes doctor` 等子命令的具体实现。
- **hermes-pm-runtime**：PM 包管理运行时，安装器把 Python、Node 及依赖的下载和 venv 管理委托给它；根包和 CLI 都依赖它来确定解释器和环境。
- **plugin-catalog**：以 YAML 描述可安装插件与能力的目录。
- **hermes**：Electron 桌面端，通过 HTTP 调用根服务与 CLI 的路由，并通过 WebSocket 连接 gateway。
- **hermes-tui**：Ink 终端界面。它以子进程方式启动 `tui_gateway.entry` 并走 stdio，或通过 WebSocket 附着到已在运行的 gateway。
- **@hermes/ink**：TUI 所用的定制 Ink 渲染引擎。
- **web**：浏览器端 dashboard。
- **@hermes/shared**：三个前端共用的协议层，提供 `JsonRpcRequestChannel`、`GatewayEventHub`、重连退避与计费类型。
- **@hermes/root-tests**：跨 package 的 JS 测试。
- **@hermes/bootstrap-installer**：TS/Rust 编写的引导安装器。
- **scripts**：Google Workspace skill 附带的辅助脚本。

运行时可分为两条路径：
- **使用路径**：前端提交 `prompt.submit` 后，回合完成并不靠 RPC 返回值来判断，而是以带 `seq` 的事件流（stream、`message.complete`）推送给客户端。审批、clarify、sudo 等请求则以 server→client request 的形式反向发出。
- **维护路径**：安装、更新与环境修复（hermes_cli 加 PM），以及回合结束后写回 session 存储、memory 和 skills 的过程。远程 gateway 拥有自己的 `state.db`，所以桌面端的每个请求都要带上 connection 和 profile 作用域，路由到真正拥有该数据的后端。

依赖图中共有 37 个循环，主要来自 hermes_cli 与根包之间的双向导入（1546 对文件），以及根包对桌面端少量的反向引用。可以把这两者看作同一个产品被拆成了多个目录，而不是彼此独立的层。

## Key concepts

- **Gateway**：单一进程，把 agent 同时暴露给 TUI、桌面端、Web 和消息平台，使用 JSON-RPC 协议，并以 `gateway.ready` 信号和心跳判断连接是否存活。
- **Event replay 与 replay epoch**：客户端为每个 session 记录 `seq` 水位线，重连后调用 `session.events.since` 补齐缺失事件。epoch 变化表示后端已重启，旧水位线随之作废，此时以 REST 读取为准。
- **Skills**：可复用的 procedural memory，由 agent 自动创建并持续改进，兼容 agentskills.io 标准，可通过 `/skill-name` 调用。
- **Memory 与 nudges**：agent 自行整理的持久知识；系统会周期性地提示 agent 把值得保留的内容写下来。
- **Toolsets 与 terminal backends**：可按需启用的工具集合，命令可在 local、Docker、SSH、Modal、Daytona 等后端中执行。
- **Profile 与 connection scope**：profile 隶属于某一个 gateway，请求按 (connection, profile) 二元组路由，避免把一台机器的配置显示到另一台机器的作用域下。
- **Approval**：敏感工具调用必须由用户确认，客户端的超时设置与后端的审批窗口保持一致。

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

