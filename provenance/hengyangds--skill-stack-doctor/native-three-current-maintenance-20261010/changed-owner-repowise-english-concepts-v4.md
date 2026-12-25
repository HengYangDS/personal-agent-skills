# Key Concepts

## Overview

`hermes-agent` is a cross-platform agent application. Work enters it through several separate entry points: the interactive CLI (`cli.py`, `hermes_cli/main.py`), the editor-facing ACP adapter (`acp_adapter/__main__.py`, `acp_adapter/server.py`), the TUI/GUI gateway (`tui_gateway/server.py`), and the package manager (`pm/cli.py`). This page covers five of the candidate symbols, which together span the *Application*, *Utility*, and *Docs & Tooling* clusters: durable session state, the Skills Hub sources, a messaging platform adapter, and toolchain provisioning. Two purpose terms, *Memory Providers* and *Tool Gateway*/toolsets, matter to the product. However, their owning abstractions (for example `MemoryProvider` in `agent/memory_provider.py` and the toolset helpers in `toolsets.py`) are not in the candidate list, so they are discussed only as context and not as core concepts.

## Core concepts

### `SessionPersistenceMixin`

This mixin gives `AIAgent` durable transcript persistence; the agent picks it up through method resolution order from `run_agent`. It writes each turn's un-flushed messages to the SQLite session database in a single transaction. Deduplication relies on an intrinsic `_DB_PERSISTED_MARKER` stamped on each written message dict, not on positional slices or `id(msg)` sets. The mixin also filters out ephemeral recovery scaffolding so that a resumed session never replays synthetic turns. It recovers from two failure modes, each retried at most once: if the session row was deleted under a live agent, it heals by recreating the row and replaying the transcript; if a compression closed the session, it adopts the live compression tip. It can also export trajectories to JSONL when save_trajectories is enabled.

**Where it lives:** `agent/session_persistence.py`

### `GitHubSource`

`GitHubSource` is the Skills Hub source that fetches skills from GitHub repositories through the Contents and Trees APIs. It ships a list of `DEFAULT_TAPS` (for example `openai/skills`, `anthropics/skills`, `NVIDIA/skills`, and science-bucket repos) and assigns `trusted` or `community` trust levels from `TRUSTED_REPOS`. When it fetches a skill, it first resolves the repository tree and pins every byte fetch to that revision. This avoids a TOCTOU gap between path validation and content download. The source rejects symlinked or unsafe bundle paths, and it retries rate limits and 5xx responses with backoff. Authentication comes from the companion `GitHubAuth` chain, which tries a PAT, then `gh auth token`, then a GitHub App token, and finally falls back to anonymous access.

**Where it lives:** `tools/skills_hub_github.py`

### `SkillsShSource`

`SkillsShSource` is the Skills Hub adapter for skills.sh. It uses skills.sh for catalog discovery and the underlying GitHub repository for content. An empty search query walks the skills.sh sitemap to enumerate the full catalog, and a non-empty query calls the search API. Each fetch or inspect normalizes the identifier and parses the skill's detail page for install commands, weekly installs, and security-audit results. The source then delegates the actual content retrieval to an internal `GitHubSource` and relabels the result as `skills.sh`. Every sitemap request goes through the hub's guarded HTTP GET, because the sitemap's `<loc>` entries are controlled by a remote party.

**Where it lives:** `tools/skills_hub_skillssh.py`

### `DiscordAdapter`

`DiscordAdapter` is the messaging-platform adapter for Discord. It is shipped as a platform plugin and sits in the *Docs & Tooling* cluster. No adapter source was supplied for this page, so its internal behavior is not described here. As related context, `toolsets.py` defines a `hermes-discord` bundle, which combines the shared core tools with the `discord` and `discord_admin` toolsets, and a direct relationship between that bundle and this class has not been established from the evidence.

**Where it lives:** `plugins/platforms/discord/adapter.py`

### `Git`

`Git` is a registered package definition in the Hermes package manager (`pm`). Like every `pm` package, its versions and hashes live in `pm/lock.json` and not in code. The package is Windows-only: it pins the PortableGit self-extracting 7z, which provides the `bash.exe` contract, and it exposes `cmd` and `usr/bin` on `PATH`. POSIX targets are declared as gaps on purpose ("POSIX uses system git by choice"), so staging the artifact on a non-Windows host raises an `InstallError`. This class shows the pattern used across `pm/packages.py`, where each target's fetch URL, verification, and gaps are expressed declaratively per package.

**Where it lives:** `pm/packages.py`

## How they connect

No dependency edges were supplied, so this section describes how the concepts relate structurally and avoids asserting call paths between them. `SessionPersistenceMixin` and `Git` both belong to the *Application* cluster, but they serve different lifecycles. The mixin is part of the agent runtime that the CLI, ACP, and gateway entry points drive turn by turn. `Git` belongs to the provisioning lifecycle reached through `pm/cli.py`. `GitHubSource` and `SkillsShSource` share the *Utility* cluster and together implement the Skills Hub. The supplied source shows that `SkillsShSource` constructs its own `GitHubSource` and delegates content fetches and trust decisions to it, which makes skills.sh a discovery layer over GitHub content. `DiscordAdapter`, in *Docs & Tooling*, represents the messaging-platform side of the system: it is a separate transport from the CLI, ACP, and TUI gateway entry points, and Discord-specific tool bundles are configured for that transport in `toolsets.py`. A useful mental model for a new reader has three parts. Entry points and platform adapters bring work into an agent. The agent persists its transcript through `SessionPersistenceMixin` and can install skills through the Skills Hub sources. The `pm` packages such as `Git` provision the native toolchain those layers run on.