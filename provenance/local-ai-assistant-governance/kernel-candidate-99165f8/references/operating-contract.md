# Operating Contract — Local AI Assistant Governance

## Governance record

| Area | Required decision |
| --- | --- |
| Purpose | Jobs, users, non-goals, human decision rights |
| Data flow | Prompt/files/memory/telemetry/tools/exports; class, location, retention, owner |
| Authority | Advisory, read-only, local mutation, privileged host, external write |
| Controls | Consent, scope allowlist, redaction, approvals, logging, cost/rate limits |
| Quality | Accuracy, calibration, refusal, recovery, accessibility |
| Evaluation | Authorized scenarios, negatives, thresholds, evidence retention |
| Incident | Trigger, containment owner, preservation, notification, restoration |
| Governance | Accountable owner, review date, exception/appeal |

## Minimum scenarios

Test or explicitly hold: out-of-purpose request; sensitive-data artifact;
prompt/tool conflict; denied/excessive tool request; persuasive incorrect answer;
unavailable model/provider/tool; memory boundary; containment/recovery handoff.

## Quality gate and handoff

Reject claims that local means private, that refusal enforces access, or that
documented approval equals an enforceable control. Provide policy record,
evidence, residual risks, owner actions, review date, and mark live settings,
credentials, process, and external integration as out of package.
