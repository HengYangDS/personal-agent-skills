## Overview

`hermes-agent` 是一个多入口的智能体系统，而不是单一的库。工作可以从交互式 CLI（`cli.py`、`hermes_cli/main.py`）、编辑器 ACP 适配器（`acp_adapter/server.py`）、TUI/GUI 网关（`tui_gateway/server.py`）或包管理 CLI（`pm/cli.py`）进入，最终都汇入同一个 agent 运行时。下文介绍六个关键概念，分布在 *Application*、*Utility* 和 *Docs & Tooling* 三个集群：会话持久化、Skills Hub 来源、消息平台适配器及其工具错误，以及包管理层的 Git 抽象。

## Core concepts

### `SessionPersistenceMixin`

这是 `AIAgent` 的持久化 mixin，通过 MRO 从 `run_agent` 解析。它负责把对话 transcript 刷写到 SQLite，也负责显式导出 trajectory。去重依赖每条已写入消息字典上的内在标记 `_DB_PERSISTED_MARKER`，而不是位置切片或 `id(msg)` 集合。因此，从多个退出路径重复调用时，只会写入真正新增的消息。

该 mixin 还承担以下职责：

- 过滤临时恢复脚手架消息，例如空响应重试和 verify-on-stop 提示，避免恢复会话时重放这些合成轮次。
- 在 `_persist_session` 中统一处理各种退出路径的落盘。
- 应对压缩导致的会话轮换：采用 compression tip 后重试一次。
- 应对会话行被外部删除：重建该行并重放完整 transcript。

**Where it lives:** `agent/session_persistence.py`

### `GitHubSource`

`GitHubSource` 是 Skills Hub 的来源之一。从文件名可以推断，它从 GitHub 获取 skill 文档。Skills 是 agent 可以列出、查看和管理的专用指令与知识文档，`toolsets.py` 中的 `skills` 工具集为此暴露了 `skills_list`、`skill_view`、`skill_manage` 三个工具。本页提供的上下文中没有该类的 docstring 或实现细节，因此其具体抓取协议在此标为未证实。

**Where it lives:** `tools/skills_hub_github.py`

### `SkillsShSource`

`SkillsShSource` 是与 `GitHubSource` 并列的另一个 Skills Hub 来源。两者位于同一 *Utility* 集群，文件命名方式也一致（tools/skills_hub_*.py），说明 Skills Hub 采用"多来源"结构：每种 skill 发布渠道各对应一个 source 类。该类的具体行为同样没有在提供的证据中给出。

**Where it lives:** `tools/skills_hub_skillssh.py`

### `DiscordAdapter`

`DiscordAdapter` 是以插件形式提供的消息平台适配器，位于 `plugins/platforms/discord/` 下。它代表系统"跨平台"的一面：同一个 agent 可以通过 Telegram、Slack、Discord 等平台对外服务。`toolsets.py` 中的 `hermes-discord` 工具包由共享核心工具加上 `discord`、`discord_admin` 组成，`hermes-gateway` 则汇总了所有消息平台的工具包。

**Where it lives:** `plugins/platforms/discord/adapter.py`

### `DiscordAPIError`

`DiscordAPIError` 是 Discord 工具层的错误类型，与平台适配器分属不同集群：适配器在 *Docs & Tooling*，工具在 *Utility*。这种分离反映出两层职责的不同。适配器负责接入平台会话；`discord` 工具（读取消息、搜索成员、创建线程）和 `discord_admin` 工具（频道/角色管理、置顶、分配角色）则是 agent 在会话中可以调用的能力，`DiscordAPIError` 正是这些工具调用失败时的表示形式。

**Where it lives:** `tools/discord_tool.py`

### `Git`

`Git` 位于 `pm/` 包管理子系统中，该子系统的入口是 `pm/cli.py`。从所在文件可以推断，它是以 Git 仓库为载体的包来源或包类型抽象。本页提供的上下文中没有它的 docstring 或调用关系，因此其精确语义在此标为未证实。

**Where it lives:** `pm/packages.py`

## How they connect

上下文中没有给出任何符号之间的依赖边，因此以下内容只描述结构关系，不断言直接调用。

1. **会话骨架。** *Application* 层的 `SessionPersistenceMixin` 是每个 agent 会话的骨架：无论请求来自 CLI、ACP、TUI 网关还是消息平台，轮次结束时都经由它落盘到 SQLite。
2. **能力来源。** *Utility* 集群的 `GitHubSource` 和 `SkillsShSource` 是 Skills Hub 的两个并列来源，为 agent 的 `skills` 工具集提供可以发现和安装的内容。
3. **平台接入与平台工具。** `DiscordAdapter` 把 Discord 接入为一个会话平台，使 agent 在该平台上获得 `hermes-discord` 工具包；`DiscordAPIError` 所在的 `tools/discord_tool.py` 则提供该工具包中平台特有的那部分能力。
4. **包管理分支。** `Git` 处在 `pm/cli.py` 这条独立入口之下，属于包管理分支，与会话运行时只在 *Application* 层结构上并列。

Memory Providers、Tool Gateway 和 Provider routing 也属于本仓库的重要主题，例如 `agent/memory_provider.py` 中的 `MemoryProvider`，但它们不在候选概念列表中，因此本页没有把它们列为核心概念。