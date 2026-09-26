---
name: skill-optimization-governance
description: Evaluate and govern improvements to an agent skill using measured task outcomes, regression controls, authority preservation, and reversible experiments. Use for skill effectiveness review, prompt/procedure simplification, trigger refinement, evaluation design, regression analysis, and optimization admission decisions; do not use to silently rewrite, promote, or deploy skills.
---

# Skill Optimization Governance

Optimize for reliable user outcomes under the same authority boundary, not for
shorter text, higher benchmark scores, or more tool use in isolation. Every
proposed change is a hypothesis that needs a baseline, target tasks, negative
cases, regression criteria, and rollback.

## Required inputs

- canonical skill revision, current owner, lifecycle, authority/non-goals, and
  change proposal;
- target task population, user outcome, baseline evidence, quality/cost/latency
  measures, and known failure modes;
- evaluation cases with expected boundary behavior, representative artifacts,
  scorer/verifier, and evidence retention;
- compatibility consumers, projection/runtime implications, approval owner,
  rollback point, and review window.

Do not optimize an undocumented behavior merely because users have adapted to
it; first decide whether it belongs in the contract.

## Optimization procedure

1. **State the hypothesis.** Link one change to one intended mechanism and
   measurable outcome. Keep policy/authority changes separate from wording or
   workflow changes.
2. **Freeze baseline and invariants.** Record current revision, task set,
   expected outputs, authority refusals, safety cases, cost/latency, and known
   defects. Protect critical negative behavior from regression.
3. **Design a representative evaluation.** Include routine, hard, ambiguous,
   out-of-scope, permission-boundary, and failure-recovery cases. Avoid
   evaluation leakage from the intended answer.
4. **Compare candidate to baseline.** Measure outcome quality, completeness,
   consistency, calibration, tool/action boundary, cost, latency, and human
   correction burden. Inspect disagreements, not only average score.
5. **Analyze regressions.** Classify lost behavior as expected trade-off,
   unacceptable regression, evaluator defect, or insufficient evidence. Do not
   bury safety regressions under a composite metric.
6. **Decide and hand off.** Recommend retain, controlled experiment, revise,
   revert, or defer. Preserve results, prompt/version hashes, evaluator
   limitations, and rollback condition. Do not apply the change.

## Failure modes

- A benchmark improvement removes a critical refusal or authority boundary.
- The evaluator sees the expected answer or a contaminated artifact.
- Token reduction is claimed as quality improvement without task evidence.
- A new trigger increases false-positive invocation but only success cases are
  measured.
- One provider/model result is generalized to all runtimes.

## Deliverable and limits

Return hypothesis, baseline, invariant set, evaluation design/results,
regressions, decision, confidence, review date, and rollback. Do not edit,
activate, promote, deploy, or delete skills; do not change host configuration,
use credentials, control processes, or write externally.

Read [references/operating-contract.md](references/operating-contract.md) for
the experiment ledger.
