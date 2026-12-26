---
name: claim-admission-auditor
description: Use when statements such as complete, installed, enabled, healthy, latest, fixed, verified, or production-ready need current evidence.
---

# Claim Admission Auditor

Audit strong claims before repeating them.

## Workflow

1. Extract the exact claim and classify it as current state, historical state, plan, or inference.
2. Find the freshest evidence and check for conflicting stale docs.
3. Use concrete dates, counts, paths, commands, and limits.
4. Downgrade unsupported claims to `pilot`, `configured`, `on-demand`, `unverified`, or `blocked`.

## Red Flags

- Old counts conflict with current doctor output.
- A generated config is treated as a real benchmark run.
- On-demand MCP is described as enabled.
- Fallback data is described as public market data.
