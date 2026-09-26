---
name: security-buddy
description: Use when deciding which security workflow to run, routing between best-practice review, threat modeling, ownership mapping, dependency risk, or deeper security scan.
---

# Security Buddy

Route security work to the right depth.

## Workflow

1. Identify the user's security intent: guidance, review, threat model, dependency audit, ownership map, finding triage, or fix.
2. Determine scope and evidence required.
3. Route to `security-best-practices`, `security-threat-model`, `security-ownership-map`, `dependency-guard`, or a provider-specific scan.
4. Keep speculative concerns separate from validated findings.
5. Report next action and required authorization before invasive scans.

## Rules

- Do not trigger deep scans for ordinary code review.
- Do not expose secrets or sensitive paths in summaries.
- Prefer scoped findings over broad alarm.
- Ask before writing tickets or external advisories.
