# Operating Contract — Agent Host Pressure

## Contract

**Objective:** Diagnose perceived agent slowness or host pressure by separating queueing, model latency, context size, tool latency, process load, and control-plane contention.

**Inputs:** symptom/time window, affected agent/host, current work type, process/resource observations, concurrent writers, and acceptable mitigation scope.

**Output:** a pressure diagnosis with measurements, bottleneck classification, safe mitigation proposal, and recheck evidence.

## Evidence ledger

Record source/system of record, revision or timestamp, scope, operator/owner, expected result, observed result, verifier, and unresolved assumption. Redact secrets and preserve relevant failure evidence.

## Completion gate

- The authoritative target and owner are explicit.
- Inputs, side effects, and audience are within scope.
- The claimed result is covered by a proportionate verifier.
- Holds, uncertainty, compatibility impact, and rollback path are visible.
- Any external or privileged action is separately approved and receipted.

## Stop / handoff

foreign process ownership is unknown; mitigation requires kill/restart/config change without authorization; metrics are absent; intervention risks data loss. Handoff the smallest blocking fact, exact artifact paths, and owner capable of resolving it; do not compensate by changing unrelated configuration or state.
