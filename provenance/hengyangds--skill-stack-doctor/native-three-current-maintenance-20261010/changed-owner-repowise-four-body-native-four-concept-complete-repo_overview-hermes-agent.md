## Project Summary

Hermes Agent 是 Nous Research 构建的自我改进型 AI agent。它接收用户从多个入口发来的对话：`hermes` 终端 UI、桌面应用、Web 仪表盘，以及经消息网关接入的 Telegram、Discord、Slack 等平台。每一轮对话都进入同一个 agent loop，由它调用任意 LLM provider、执行工具并驱动 terminal backend。最终产出流式回复和工具结果，同时留下持久化的记忆、技能、会话记录与定时自动化的投递。它面向想在任何地方使用 agent 的个人和团队：agent 可以跑在 $5 VPS、GPU 集群或 serverless 环境上，用户在手机上通过 Telegram 与它对话，它则在云端 VM 上干活。

它与普通 chat agent 的区别在于内置的 learning loop。这个闭环由几种互补的知识视图组成，各自回答不同的问题：

- **Memory** 是 agent 自己整理的持久事实，并有周期性 nudge 提醒它把知识写下来。它回答"我知道什么"。
- **Skills** 是 procedural memory：复杂任务完成后，agent 自动生成技能，并在使用中继续改进。它回答"我会怎么做"。
- **会话检索** 基于 FTS5 全文搜索加 LLM 摘要，提供跨会话的回忆。它回答"我们以前谈过什么"。
- **用户建模** 借助 Honcho 的 dialectic 方法，逐步加深对用户的理解。它回答"你是谁"。

这四者不是同一个分数或扫描器的不同说法，而是分别供给 agent loop 的上下文来源。

## System map

用户通过终端 UI、Web 或桌面应用发起对话，请求经 CLI 与 gateway JSON-RPC 进入 Python agent 核心，PM 管理其运行环境，共享契约层保证各前端说同一种协议。 6 more parts are not shown. Only the strongest links are drawn.

```mermaid
flowchart TB
  subgraph tier_actor["Who uses it"]
    direction LR
    n_actor_user(["<b>用户</b><br/><small>发起对话与配置</small>"]):::actor
    n_actor_api(["<b>API 客户端</b><br/><small>以编程方式调用 agent</small>"]):::actor
  end
  subgraph tier_surface["Ways in"]
    direction LR
    n_apps_desktop["<b>桌面应用</b><br/><small>Electron 图形界面</small>"]:::surface
    n_ui_tui["<b>终端 UI</b><br/><small>交互式对话与流式输出</small>"]:::surface
    n_web["<b>Web 仪表盘</b><br/><small>浏览器中管理与对话</small>"]:::surface
  end
  subgraph tier_service["Server"]
    direction LR
    n_root["<b>Agent 核心</b><br/><small>agent loop、工具与网关</small>"]:::service
    n_hermes_cli["<b>Hermes CLI</b><br/><small>命令、配置与本地服务</small>"]:::service
  end
  subgraph tier_engine["Engine"]
    direction LR
    n_ui_tui_packages_hermes_ink["<b>Ink 渲染引擎</b><br/><small>终端组件渲染</small>"]:::engine
    n_hermes_cli_subcommands["<b>CLI 子命令</b><br/><small>各子命令的具体实现</small>"]:::engine
    n_pm["<b>包管理运行时</b><br/><small>管理 Python 与依赖环境</small>"]:::engine
    n_apps_shared["<b>共享契约层</b><br/><small>JSON-RPC 通道与事件类型</small>"]:::engine
  end
  n_actor_user -->|"启动并对话"| n_ui_tui
  n_actor_user -->|"打开使用"| n_web
  n_actor_api -->|"调用"| n_root
  n_apps_desktop -->|"发送请求"| n_root
  n_apps_desktop -->|"发送请求"| n_hermes_cli
  n_web -->|"发送请求"| n_hermes_cli
  n_hermes_cli ==>|"导入并驱动"| n_root
  n_apps_desktop -->|"复用协议"| n_apps_shared
  n_hermes_cli -->|"管理环境"| n_pm
  n_root -->|"解析依赖"| n_pm
  n_ui_tui -->|"渲染界面"| n_ui_tui_packages_hermes_ink
  n_hermes_cli -->|"分派"| n_hermes_cli_subcommands
  n_ui_tui -->|"复用协议"| n_apps_shared
  n_web -->|"复用协议"| n_apps_shared
  n_hermes_cli_subcommands -->|"调用核心"| n_root
  n_root -->|"引用"| n_apps_desktop
  click n_apps_desktop "?page=module_page%3Aapps%2Fdesktop" "Open the 桌面应用 page"
  click n_ui_tui "?page=module_page%3Aui-tui" "Open the 终端 UI page"
  click n_web "?page=module_page%3Aweb" "Open the Web 仪表盘 page"
  click n_root "?page=module_page%3Aagent" "Open the Agent 核心 page"
  click n_hermes_cli "?page=module_page%3Ahermes_cli" "Open the Hermes CLI page"
  click n_ui_tui_packages_hermes_ink "?page=module_page%3Aui-tui%2Fpackages%2Fhermes-ink" "Open the Ink 渲染引擎 page"
  click n_hermes_cli_subcommands "?page=module_page%3Ahermes_cli%2Fsubcommands" "Open the CLI 子命令 page"
  click n_pm "?page=module_page%3Apm" "Open the 包管理运行时 page"
  click n_apps_shared "?page=module_page%3Aapps" "Open the 共享契约层 page"
  classDef actor stroke-dasharray:4 4
  classDef surface stroke-width:2px
  classDef service stroke-width:2px
  classDef engine stroke-width:1px
```

## Architecture

代码重心在仓库根目录的 Python 核心 **hermes-agent**。它包含 agent loop（`run_agent.py`）、`agent/` 下的模型调用与 memory provider、工具与 computer-use 后端、消息网关的平台适配器、ACP 适配器，以及为前端提供 JSON-RPC 的 `tui_gateway/server.py`。

周边各包的分工如下：

- **hermes_cli** 是 `hermes` 命令本身，负责配置、模型选择、本地运行时引导、代理服务和仪表盘认证。`hermes_cli/config.py` 是全仓库被依赖最多的模块之一。
- **subcommands** 存放各个子命令（auth、backup、browser、approvals 等）的实现，由 CLI 分派调用。
- **hermes-pm-runtime** 是包与环境管理器（PM），负责 uv、venv 和构建环境。安装器把 Python、Node.js 等依赖委托给它，CLI 与核心都会导入它。
- **hermes-tui** 是基于 Ink 的终端 UI。
- **@hermes/ink** 是它所依赖的 Ink 渲染引擎分支。
- **@hermes/shared** 是三个 TypeScript 前端共享的契约层，包括 JSON-RPC channel、gateway 事件类型和计费策略。
- **hermes** 是 Electron 桌面应用，通过 HTTP 调用核心与 CLI 提供的路由。
- **web** 是浏览器仪表盘，调用 CLI 侧的服务。
- **plugin-catalog** 是 YAML 形式的插件目录。
- **@hermes/root-tests** 承载跨包的 JS 测试。
- **@hermes/bootstrap-installer** 是 Rust/TypeScript 编写的首次安装引导程序。
- **scripts** 是 Google Workspace 技能附带的辅助脚本。

**使用路径**：前端与核心之间的共享协议是 gateway JSON-RPC。TUI 有两种接入方式：一是以子进程启动 `tui_gateway.entry`，经 stdio 通信；二是通过 WebSocket attach 到已在运行的 gateway。桌面端与 Web 端则使用 `apps/shared/src/json-rpc-channel.ts` 中同一个 `JsonRpcRequestChannel`。这个 channel 统一处理请求 id、超时、心跳和重连后的 `open_requests` 重放。因此一个会话可以先后被多个界面接管，未回答的审批不会因断线丢失。

**维护路径**：PM 与 bootstrap installer 负责安装和更新运行环境。agent 在对话之后写入 memory、生成或改进 skill、索引会话，这些都是在更新存储下来的知识。

依赖权重高度集中：`hermes_constants.py` 与 CLI 配置位于 import graph 的中心，CLI 与核心之间有上千对跨文件导入。仓库共有 37 个循环依赖。它们主要说明 CLI 与核心并非干净分层：子命令会反向导入核心，核心也有少量导入指向桌面端。修改这些边界时，需要把两侧视为一个整体来测试。

## Key concepts

- **Learning loop**：agent 自我改进的闭环。它在任务中积累 memory 与 skills，在后续会话里检索并使用它们，并在使用中修正。
- **Skills**：可复用的过程性知识，兼容 agentskills.io 开放标准。用户可以通过 `/<skill-name>` 直接调用，也可以从 Skills Hub 获取。
- **Messaging gateway**：单个进程承载多个消息平台。每个平台由一个 platform adapter 接入，这些适配器负责收发消息、语音转写和跨平台会话连续性。
- **TUI gateway 与 server request**：前端与核心之间的 JSON-RPC 协议。除了普通的请求和事件，后端还会反向向界面发起 clarify、approval、sudo 等请求，由界面回答。
- **Toolsets 与 terminal backends**：工具按 toolset 启用。命令可以在 local、Docker、SSH、Singularity、Modal、Daytona、Vercel Sandbox 等后端执行，其中部分后端支持空闲休眠。
- **Providers 与 Nous Portal**：模型可以随时切换，无需改代码。Nous Portal 用一个订阅提供模型访问和 Tool Gateway，后者统一路由搜索、图像、TTS 与云浏览器。
- **Cron automations**：用自然语言定义的定时任务，可在无人值守时运行，结果投递到任意平台。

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

