---
name: productivity-first-resource-governance
description: Make resource decisions by net productive outcome, not by raw process count, token use, or cache size alone.
---

# Productivity-First Resource Governance

Make resource decisions by net productive outcome, not by raw process count, token use, or cache size alone.

## Required inputs

capability/task outcome, measured resource cost, duplicate-work evidence, user impact, safety/privacy constraints, and alternatives.

## Procedure

1. Define the capability outcome and who benefits from it.
2. Measure resource use alongside throughput, quality, failure rate, and interruption cost.
3. Identify unnecessary duplication, stale retry loops, poor triggering, or a mechanism defect before considering removal.
4. Compare retain/route/optimize/defer with expected net gain and explicit risk.
5. Implement only approved reversible changes, then remeasure outcome and cost.

## Deliverable

a resource decision record with outcome metrics, cost evidence, chosen intervention, verifier, and revisit trigger.

## Evidence and verification

Bind the result to the authoritative source, revision or timestamp, input scope, expected versus observed outcome, and the smallest verifier that actually exercises the claim. Label unverified requirements as holds; do not turn a dry run, discovery result, or successful command exit into a broader success claim.

## Stop conditions

cost is measured without outcome; useful capacity would be removed solely for appearance; safety/privacy boundary conflicts; data is too weak for a decision.

## Authority boundary

This portable package does not authorize installation or upgrade, host/MCP configuration, credential retrieval or storage, process start/stop/restart, destructive cleanup, remote write, or lifecycle promotion. Route any such action to its owning control plane with explicit current user authorization.

Read [`references/operating-contract.md`](references/operating-contract.md) before high-impact use.
