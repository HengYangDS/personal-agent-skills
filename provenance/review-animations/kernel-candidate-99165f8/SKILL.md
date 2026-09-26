---
name: review-animations
description: Use only for explicit review of existing UI motion or animation code, recordings, or implemented transitions where motion craft, performance, interruptibility, and reduced-motion behavior need a pass/block decision.
---

# Reviewing Animations

Review existing motion against a high craft bar. This is a review-only skill: it
does not add features, rewrite unrelated UI, or approve a design from static
source alone. Approval is earned from a scoped artifact, current evidence, and
motion-specific checks.

## Inputs and scope

Require the diff/files or recording, component and user task, trigger frequency,
interaction mode (pointer/keyboard/touch), expected motion purpose, affected
viewport/device, reduced-motion expectation, and acceptance target. If no
running surface or recording exists, state that feel/performance findings are
source-inferred rather than observed.

## Procedure

1. Inventory each changed motion: trigger, purpose, frequency, property,
   duration/easing, origin, interruption path, and reduced-motion behavior.
2. Inspect the current implementation and, when available, reproduce the motion
   at normal speed and rapid repetition. Review keyboard-triggered paths
   separately from pointer/touch paths.
3. Apply the exact values and exceptions in
   [`references/STANDARDS.md`](references/STANDARDS.md), not approximations.
4. Prioritize deletion or reduction before more elaborate motion. Classify a
   finding as feel-breaking, simplification, performance, interruptibility/
   timing, physicality/cohesion, or accessibility.
5. Verify the proposed repair against the same trigger/state. If proof is
   unavailable, issue a hold rather than an approval.

## Required output

Start with one row per issue:

| Severity | `file:line` / state | Before | Required direction | Why / standard | Verifier |
| --- | --- | --- | --- | --- | --- |

Then give a verdict: **Block**, **Approve with holds**, or **Approve**. State
the reviewed artifact, interaction modes, whether motion was observed, and
untested states. A source-only review cannot approve runtime smoothness or real
reduced-motion behavior.

## Safety and failure handling

Do not install animation libraries, change design tokens/configuration, grant
permissions, restart apps/servers, or edit code to make a review executable.
Do not use a recording from an unrelated build as proof. Route missing runtime,
device, project dependency, or host-control request to its owner with the
component, trigger, exact block, and requested verifier.

Curated source and license information remain in
[`references/UPSTREAM.md`](references/UPSTREAM.md) and
[`references/LICENSE`](references/LICENSE). The operating evidence contract is
in [`references/operating-contract.md`](references/operating-contract.md).
