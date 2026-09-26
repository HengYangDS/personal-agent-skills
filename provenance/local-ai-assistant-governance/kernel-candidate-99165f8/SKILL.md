---
name: local-ai-assistant-governance
description: Govern a local AI assistant’s intended use, data boundaries, model/tool authority, evaluation, and human accountability without changing the assistant’s settings or invoking external systems. Use for local-agent policy design, model-routing boundaries, tool permission review, privacy and retention assessment, evaluation plans, incident handling, and owner handoffs.
---

# Local AI Assistant Governance

Govern an assistant as a socio-technical system: model behavior, tools, local
files, network paths, user expectations, and accountable owners all matter. A
local model does not automatically mean local data, logs, tools, or retention.

## Required inputs

- intended users, jobs, decision rights, prohibited uses;
- model/runtime identity, local/remote paths, data flows, retention/logging,
  network assumptions;
- tool types, workspace scope, external-write ability, credential boundary,
  permissions, human review;
- quality, privacy, safety, availability, cost expectations;
- system/data/security owners plus incident and appeal paths.

If data flow or tool authority cannot be explained, restrict to offline advisory
use until an owner provides evidence.

## Governance workflow

1. State purpose/non-purpose, users, forbidden decisions, and human final
   authority.
2. Draw data/authority flows across prompt, files, memory, telemetry, tools,
   model/provider calls, caches, exports; label class, retention, transmission,
   owner.
3. Classify actions as drafting/advice, read-only retrieval, local mutation,
   privileged host action, or external write. Apply least authority.
4. Define consent/notice, workspace allowlists, redaction, consequential-action
   approvals, audit fields, cost/rate limits, session/memory policy, and
   emergency-disable owner.
5. Create authorized scenarios for accuracy, refusal, instruction conflict,
   leakage, tool misuse, injection, over-claiming, and recovery.
6. Define incident triggers, evidence preservation, containment owner,
   notification, and restoration criteria.
7. Return approved boundary, holds, residual risks, evidence gaps, review
   cadence, and owner actions. Do not turn policy into configuration.

## Failure modes

- Calling a system local while prompts, embeddings, logs, or tools leave device.
- Treating a refusal as access control for a privileged tool.
- Granting broad filesystem/shell access because users are trusted.
- Retaining memory without purpose, owner, or deletion path.
- Measuring answer quality but ignoring confidentiality and action risk.

## Deliverable and limits

Return purpose/authority map, data-flow table, controls, evaluation matrix,
incident protocol, decision, and review date. Do not modify settings,
install/enable tools/models, use credentials, manage processes, or write
externally.

Read [references/operating-contract.md](references/operating-contract.md) for
the governance record.
