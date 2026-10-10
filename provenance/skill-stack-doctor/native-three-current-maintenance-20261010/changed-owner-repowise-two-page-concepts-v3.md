## Overview

`hermes-agent` 是一个多入口的 Agent 运行时。工作可以从 `cli.py`、`hermes_cli/main.py`、`acp_adapter/server.py`、`tui_gateway/server.py`、`pm/cli.py` 等边界进入，最终汇聚到同一个 Agent 循环。本页挑出 5 个承重概念，分别落在 *Application*、*Utility* 和 *Docs & Tooling* 三个聚类中：

- 会话转录如何持久化；
- Skills Hub 如何发现并拉取技能；
- 运行时工具如何被跨平台地打包；
- 消息平台适配器如何接入。

仓库词汇里的 Memory Providers 与 toolset 体系（`agent/memory_provider.py`、`toolsets.py`）同样重要，但它们的符号不在候选列表中，因此本页只把它们当作背景提及，不单列为概念。

## Core concepts

### `SessionPersistenceMixin`

这是 `AIAgent` 的 mixin，负责把会话转录持久化到 SQLite，并在显式请求时导出 trajectory。它通过 MRO 从 `run_agent` 解析而来。

- **去重方式：** 每个已写入的消息 dict 上都会打一个内在标记 `_DB_PERSISTED_MARKER`。多个退出路径重复调用 flush 时，只会写入真正的新消息。它不依赖会漂移的位置切片，也不依赖可能被地址复用误伤的 `id(msg)` 集合。
- **临时脚手架过滤：** 带 `_empty_recovery_synthetic`、`_thinking_prefill` 等标志的恢复脚手架永远不会进入持久转录。
- **一次性重试：** 遇到压缩导致会话关闭时，它会采纳 live tip 后重试一次；会话行被外部删除时，它会重建该行并重放完整转录。两种重试都只做一次。

**Where it lives:** `agent/session_persistence.py`

### `GitHubSource`

这是 Skills Hub 的 GitHub 适配器，是 `SkillSource` 的实现，通过 GitHub Contents/Trees API 从一组 "tap" 仓库中搜索和下载技能。

- **默认 tap：** 包括 `openai/skills`、`anthropics/skills`、`NVIDIA/skills` 以及 science bucket 等仓库。
- **信任分级：** 信任级别由 tools/skills_guard.py 中的 `TRUSTED_REPOS` 决定，结果为 `trusted` 或 `community`。
- **下载安全：** `fetch` 会先解析仓库树，再把每次字节读取都钉到同一个 tree revision 上，以避免 TOCTOU。指向 symlink 的引用路径会被视为逃逸尝试，直接拒绝。
- **认证：** 由同文件中的 `GitHubAuth` 按优先级尝试 PAT、`gh auth token`、GitHub App，最后退回匿名访问。被 GitHub 返回 401 的凭据会被跳过。

**Where it lives:** `tools/skills_hub_github.py`

### `SkillsShSource`

这是 Skills Hub 面向 skills.sh 的适配器。它通过 skills.sh 发现技能目录，内容则交给底层 GitHub 仓库拉取。

- **组合关系：** 构造时它会持有一个 `GitHubSource` 实例。`fetch` 和 `inspect` 先把 skills.sh 标识符规范化，再尝试若干候选 GitHub 路径，最后把结果重新标记为 `skills.sh` 来源。
- **目录枚举：** 空查询会遍历 sitemap 来枚举完整目录。每一跳都经过 hub 的受保护 GET，因为 sitemap 的 `<loc>` 条目由远端控制。

**Where it lives:** `tools/skills_hub_skillssh.py`

### `Git`

这是 `pm` 包管理器中的一个注册包，属于 `BinaryPackage`，体现了 "Cross-platform" 运行时供应的思路。

- **仅限 Windows：** 它只在 Windows 上生效，钉住的是 PortableGit 自解压 7z，用来提供 `bash.exe` 契约。
- **POSIX 刻意留空：** 所有 POSIX 目标通过 `gaps` 声明 "POSIX uses system git by choice"。这是有意的缺口，而不是遗漏。
- **版本锁定：** 版本和哈希不写在代码里，而是记录在 `pm lock` 生成的 `pm/lock.json` 中。

**Where it lives:** `pm/packages.py`

### `DiscordAdapter`

这是 Discord 消息平台的适配器，位于平台插件目录下。它代表 Agent 通过消息平台（而非 CLI 或编辑器）接收工作的那条入口路径。`toolsets.py` 中的 `hermes-discord` 工具集正是为这类平台会话准备的：共享的核心工具，再加上 `discord` 和 `discord_admin`。相关的 `DiscordAPIError` 位于 `tools/discord_tool.py`，属于 Discord 工具侧。所提供的上下文没有给出这两者的内部细节，因此这里不展开。

**Where it lives:** `plugins/platforms/discord/adapter.py`

## How they connect

所提供的结构化上下文没有列出符号间的依赖边，因此以下大多是聚类和层级层面的关系。唯一的例外是 `SkillsShSource` 与 `GitHubSource`：仓库源码直接表明前者组合并委托后者。

整体可以按一个会话的生命周期来理解：

1. **入口：** 一次会话从 CLI、ACP、TUI gateway 或 `DiscordAdapter` 这样的平台插件（*Docs & Tooling* 聚类）进入，交给 *Application* 层的 Agent 循环。
2. **持久化：** 每一轮对话结束、或出现任何退出路径时，`SessionPersistenceMixin` 把转录可靠地写入 SQLite。
3. **能力扩展：** Agent 的技能来自 *Utility* 聚类里的 Skills Hub。`GitHubSource` 负责可信度分级和固定 revision 的下载，`SkillsShSource` 在其之上叠加 skills.sh 的目录发现。
4. **运行时供应：** 在更底层，`pm/packages.py` 中的 `Git` 等注册包为不同目标平台供应钉住版本的二进制工具。

一句话概括这四个环节：入口适配器决定"从哪里来"，持久化 mixin 决定"如何留下"，Skills Hub 决定"能做什么"，`pm` 包决定"在哪个平台上能跑"。