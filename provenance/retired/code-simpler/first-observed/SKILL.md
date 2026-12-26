---
name: code-simpler
description: Use when simplifying code, reducing abstractions, deleting dead paths, shrinking dependencies, or challenging over-engineered implementations.
---

# Code Simpler

Make code smaller only when behavior and tests stay intact.

## Workflow

1. Identify the behavior that must remain unchanged.
2. Find duplication, speculative abstractions, unused branches, dependency bloat, and naming indirection.
3. Prefer deletion, local functions, and direct data flow over new frameworks.
4. Run focused tests before and after meaningful simplification.
5. Explain net behavior, deleted complexity, and residual risk.

## Guardrails

- Do not simplify by removing required edge cases.
- Do not combine simplification with unrelated feature work.
- Use `ponytail-review` when the user wants review-only YAGNI/deletion feedback.
