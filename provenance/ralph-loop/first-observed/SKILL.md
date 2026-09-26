---
name: ralph-loop
description: Use when the user wants autonomous goal pursuit, self-continuation, repeated progress checks, stop-hook style loops, or "keep going until done" behavior.
---

# Ralph Loop

Run bounded autonomous progress loops without making false completion claims.

## Workflow

1. Convert the user's request into a measurable goal and stop condition.
2. Keep a short plan or durable planning files for multi-step work.
3. Work in loops: inspect state, act, verify, update progress, decide continue/stop.
4. Stop only when the goal is met, the user redirects, or the same blocker repeats enough to require input.
5. Before final response, run a completion audit and report evidence.

## Guardrails

- Do not loop without a concrete stop condition.
- Do not retry the same failing action indefinitely.
- Do not mark complete without verification output.
- Respect newer user messages over older loop intent.
