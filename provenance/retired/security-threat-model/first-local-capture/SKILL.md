---
name: security-threat-model
description: Use when the user explicitly asks to threat model a repo, codebase, service, or path, including AppSec threats, abuse paths, trust boundaries, or mitigations.
---

# Security Threat Model

Produce a repository-grounded AppSec threat model with explicit assumptions.

## Workflow

1. Define scope, deployment model, exposure, auth expectations, and out-of-scope areas.
2. Discover runtime entrypoints, data stores, parsers, auth, integrations, secrets/config, logging, and CI/release surfaces.
3. Derive assets, trust boundaries, entry points, attacker capabilities, and non-capabilities.
4. Enumerate realistic abuse paths tied to evidence, prerequisite, control, gap, mitigation, detection, likelihood, impact, and priority.
5. Ask targeted clarification questions only when answers materially change ranking or scope.
6. Write a concise Markdown report with stable threat IDs.

Detailed output contract and control wording live in `${CODEX_HOME:-$HOME/.codex}/tools/security-threat-model/references/`.
