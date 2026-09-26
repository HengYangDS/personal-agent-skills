---
name: agent-host-pressure
description: Diagnose perceived agent slowness or host pressure by separating queueing, model latency, context size, tool latency, process load, and control-plane contention.
---

# Agent Host Pressure

Diagnose perceived agent slowness or host pressure by separating queueing, model latency, context size, tool latency, process load, and control-plane contention.

## Required inputs

symptom/time window, affected agent/host, current work type, process/resource observations, concurrent writers, and acceptable mitigation scope.

## Procedure

1. Measure before changing: queue state, CPU/memory/disk pressure, process count, network/tool latency, and context/task size.
2. Classify bottleneck as compute, I/O, model/service, tool, scheduling, contention, or workload shape.
3. Preserve productive work; optimize duplicate execution, poor routing, or stale tasks before reducing useful capacity.
4. Propose smallest reversible mitigation with expected evidence and owner.
5. Verify symptom change and report residual bottleneck rather than declaring generic health.

## Deliverable

a pressure diagnosis with measurements, bottleneck classification, safe mitigation proposal, and recheck evidence.

## Evidence and verification

Bind the result to the authoritative source, revision or timestamp, input scope, expected versus observed outcome, and the smallest verifier that actually exercises the claim. Label unverified requirements as holds; do not turn a dry run, discovery result, or successful command exit into a broader success claim.

## Stop conditions

foreign process ownership is unknown; mitigation requires kill/restart/config change without authorization; metrics are absent; intervention risks data loss.

## Authority boundary

This portable package does not authorize installation or upgrade, host/MCP configuration, credential retrieval or storage, process start/stop/restart, destructive cleanup, remote write, or lifecycle promotion. Route any such action to its owning control plane with explicit current user authorization.

Read [`references/operating-contract.md`](references/operating-contract.md) before high-impact use.
