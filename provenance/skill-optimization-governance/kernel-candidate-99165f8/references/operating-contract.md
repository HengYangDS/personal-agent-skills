# Operating Contract — Skill Optimization Governance

## Experiment ledger

| Field | Required content |
| --- | --- |
| Hypothesis | One change, mechanism, target user outcome |
| Baseline | Canonical revision/hash, task set, measures, known limits |
| Invariants | Authority/refusal, safety, compatibility, required deliverables |
| Candidate | Exact changed revision/hash and intended scope |
| Evaluation | Cases, artifact provenance, scorer, model/runtime, contamination controls |
| Results | Quality, consistency, cost, latency, correction burden, confidence |
| Regressions | Case-level losses, severity, trade-off acceptance, evidence gap |
| Decision | Retain, experiment, revise, revert, defer; owner, review, rollback |

## Required case classes

Include normal, difficult, ambiguous, out-of-scope, permission-boundary,
negative/safety, and recovery cases. Tag every result by case class; do not hide
boundary failures in an aggregate.

## Decision rule

Reject or revise if an invariant regresses, evaluator provenance is contaminated,
or observed gain is not robust across material task variation. A limited pilot
may be appropriate only with explicit scope and rollback owner.

## Handoff

Provide ledger, raw/derived evidence locations, limitations, owner action, and
re-evaluation trigger. This record does not authorize application of change.
