---
name: agent-workstation-status
description: Use when checking readiness.
---
# Agent Workstation Status

Run status tool; report capability state, evidence, productive utilization, and
only evidence-backed recommendations.

## Productivity-first resource rule

Report availability and correctness separately from CPU, memory, MCP, SKILL,
and agent usage. High usage is a capacity signal, not an attention state. A
recommendation may constrain or repair work only when there is demonstrated
waste, a concrete mechanism defect, actual failure, memory pressure, or a
reproducible user-visible impact.
