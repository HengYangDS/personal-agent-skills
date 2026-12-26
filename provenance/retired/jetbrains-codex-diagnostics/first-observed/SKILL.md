---
name: jetbrains-codex-diagnostics
description: Use when diagnosing JetBrains PyCharm AI Chat or Codex profile issues, stale sessions, missing skills, proxy/header gaps, local state mismatch, or IDE-backed Codex behavior.
---

# JetBrains Codex Diagnostics

Diagnose the JetBrains-managed Codex profile as a separate runtime from global `~/.codex`.

## Workflow

1. Identify active `CODEX_HOME`, JetBrains cache path, and whether the issue is UI, runtime, auth, proxy, or skills visibility.
2. Inspect local state before blaming repo code: `.agentsession`, `state_5.sqlite`, logs, config, plugin roots, and environment.
3. Compare global and JetBrains skill/config state when skills or tools are missing.
4. Check proxy/header environment for fresh-thread or subagent failures.
5. Make host-local repairs when requested and verify against the actual IDE-backed path.

## Guardrails

- Do not assume `~/.codex` is the active IDE profile.
- Do not claim UI/session repair until the visible backing state is accounted for.
- Keep repo policy separate from host-local IDE fixes.
