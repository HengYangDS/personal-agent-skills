---
name: playwright-scout
description: Use when doing a quick browser reconnaissance pass over a web app before deeper Playwright tests, visual QA, or frontend debugging.
---

# Playwright Scout

Map a rendered app before writing deeper browser tests.

## Workflow

1. Identify the target URL, viewport set, and primary user flows.
2. Capture page title, console errors, network failures, key landmarks, and first-screen layout.
3. Exercise one representative interaction per core flow.
4. Note blockers, flaky selectors, auth gates, and visual risks.
5. Hand off to `playwright` or `playwright-interactive` for deeper testing when needed.

## Rules

- Prefer stable role/text selectors over brittle CSS selectors.
- Do not claim visual correctness from DOM inspection alone.
- Record exact URL, viewport, and browser errors.
- Keep scout runs fast and read-oriented.
