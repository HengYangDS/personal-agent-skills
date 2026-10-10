## Overview

`hermes-agent` is a personal AI agent with several entry points, including `cli.py`, `hermes_cli/main.py`, `tui_gateway/server.py`, the ACP adapter under `acp_adapter/`, and the package manager CLI in `pm/cli.py`. Five load-bearing concepts from the candidate list give a useful mental model of the code:

- durable session transcripts, in the *Application* cluster;
- the Skills Hub sources for GitHub and skills.sh, in the *Utility* cluster;
- a messaging platform adapter, in the *Docs & Tooling* cluster;
- a managed tool package, also in the *Application* cluster.

The candidate list does not include the memory-provider abstraction (`agent/memory_provider.py`) or the toolset registry (`toolsets.py`). This page mentions them only as surrounding context and does not treat them as core concepts.

## Core concepts

### `SessionPersistenceMixin`

`SessionPersistenceMixin` gives `AIAgent` durable transcript persistence. It is mixed in and resolved through the MRO from `run_agent`. `_persist_session` is the save path that the docstring describes as running "on any exit path". It does the following under a per-agent persist lock:

1. Drops trailing empty-response scaffolding.
2. Flushes unwritten messages to SQLite.
3. Drains queued token-count deltas.

Deduplication uses the intrinsic `_DB_PERSISTED_MARKER` stamped on each written message dict. It does not rely on positional slices or `id()` sets. Ephemeral recovery scaffolding is never written. If a flush fails, `_db_flush_failed` classifies the error and allows at most one retry: either adopting a live compression tip, or healing a session row that was deleted. Every other failure closes and returns `False`. The mixin also exports trajectories to JSONL when save_trajectories is enabled.

**Where it lives:** `agent/session_persistence.py`

### `GitHubSource`

`GitHubSource` is the Skills Hub adapter that fetches skills from GitHub repositories through the Contents and Trees APIs. It searches a list of default "taps", including `openai/skills`, `anthropics/skills`, `huggingface/skills`, `NVIDIA/skills`, and a science bucket. It assigns `trusted` or `community` trust according to `TRUSTED_REPOS` in tools/skills_guard.py.

When it fetches a skill bundle, it resolves the repository tree first and pins every byte fetch to that revision to avoid TOCTOU drift. It rejects symlinked or unsafe paths. If a blob fetch fails, it records no revision, so a later update check can fill the gap. Authentication goes through the companion `GitHubAuth`, which tries these credentials in order: PAT, `gh auth token`, GitHub App, then anonymous access. A credential that receives a 401 is rejected, and the chain falls through to the next one.

**Where it lives:** `tools/skills_hub_github.py`

### `SkillsShSource`

`SkillsShSource` is the skills.sh adapter for the Skills Hub. Its docstring states that it discovers skills through skills.sh and fetches their content from the underlying GitHub repository. In the source, its constructor builds its own `GitHubSource` from the shared `GitHubAuth`, and it delegates trust levels and bundle fetches to that instance.

A query with text uses the skills.sh search API. An empty query walks the sitemap to enumerate the full catalog. If that walk fails, it falls back to the featured strip on the skills.sh homepage. If only some sitemap shards can be read, it returns the partial results without caching them. Identifiers are wrapped as `skills-sh/<owner>/<repo>/<skill>`.

**Where it lives:** `tools/skills_hub_skillssh.py`

### `DiscordAdapter`

`DiscordAdapter` is the Discord messaging-platform adapter. It is shipped as a plugin under `plugins/platforms/`. No source for the class was supplied, so this page does not describe its methods. Structurally, it is one of the messaging surfaces that sit beside the CLI, TUI, and Desktop.

`toolsets.py` defines a matching `hermes-discord` bundle. That bundle contains the shared core tools plus the `discord` and `discord_admin` tools. The bundle description notes that terminal safety checks use dangerous-command approval.

**Where it lives:** `plugins/platforms/discord/adapter.py`

### `Git`

`Git` is one of the tool packages that the `pm` package manager registers. Its docstring scopes it to Windows only: Git for Windows carries the `bash.exe` contract, while POSIX targets intentionally use the system git, which the package declares as gaps. The pinned artifact is a PortableGit self-extracting 7z.

On a non-Windows host, `unpack` raises `InstallError`. On Windows, it executes a scratch copy of the archive with a 600-second timeout. It then exposes `cmd/` and `usr/bin` on `PATH` through `env`. Versions and hashes are kept in `pm/lock.json`, not in the package definition.

**Where it lives:** `pm/packages.py`

## How they connect

No dependency edges between these concepts were supplied, so this section describes how their clusters relate rather than asserting calls between symbols.

The *Application* cluster contains the agent runtime. In that cluster, `SessionPersistenceMixin` makes each conversation durable, and `Git` belongs to the `pm` layer that provisions the host tools the runtime depends on, such as git on Windows.

The *Utility* cluster contains the Skills Hub. `GitHubSource` and `SkillsShSource` are interchangeable skill sources there. The skills.sh source composes a GitHub source internally to fetch content, so both share one trust and fetch path.

The *Docs & Tooling* cluster contains platform plugins such as `DiscordAdapter`. These plugins carry the same agent onto messaging surfaces. Each surface is paired with a platform toolset bundle defined in `toolsets.py`.

Read together, the concepts follow a layering:

- a surface admits user input, such as the CLI entry points or a platform adapter;
- the Application-layer agent executes the turn and persists the transcript;
- Utility-layer sources supply installable skills;
- `pm` packages supply the native binaries the tools rely on.