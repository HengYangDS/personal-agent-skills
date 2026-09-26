# Animation Review Operating Contract

## Review inventory

| Motion | Trigger/frequency | Purpose | Property and timing | Interrupt path | Reduced-motion path | Evidence |
| --- | --- | --- | --- | --- | --- | --- |

Populate this before deciding. For keyboard or high-frequency actions, first
ask whether the motion should exist at all. For each issue, name the exact
standard row/value, the user consequence, and the smallest same-state verifier.

## Evidence limits

- **Source:** supports declared property, duration, easing, and code path.
- **Recording/runtime at stated device:** supports observed origin, cadence,
  visual cohesion, and obvious clipping.
- **Performance profile:** supports dropped-frame or layout/recalc claims.
- **Reduced-motion run:** supports the actual alternate behavior.

Do not infer a runtime-only conclusion from source. Do not turn an unavailable
runtime or device into approval; issue `Approve with holds` or `Block` as scope
requires.

## Handoff

For blocked evidence, provide component, trigger, device/state, existing
artifact, exact missing capability, relevant owner, and desired proof. Host
configuration, tools, dependencies, process restarts, and external publication
remain outside this package.
