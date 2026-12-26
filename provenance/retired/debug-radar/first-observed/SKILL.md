---
name: debug-radar
description: Use when diagnosing bugs, failures, regressions, flaky behavior, unexpected output, or unclear error reports before proposing fixes.
---

# Debug Radar

Find the failing layer before changing code.

## Workflow

1. State the observed symptom, expected behavior, scope, and last-known-good signal.
2. Reproduce with the smallest safe command or interaction.
3. Classify the layer: input, environment, dependency, config, data, code path, race, test harness, or external service.
4. Form one falsifiable hypothesis at a time and run a targeted probe.
5. Fix only after evidence points to a cause; then verify the original symptom.

## Rules

- Do not skip reproduction unless the issue is destructive or inaccessible.
- Preserve exact error text and commands.
- Avoid broad rewrites during diagnosis.
- After repeated failed attempts, change strategy instead of retrying the same probe.
