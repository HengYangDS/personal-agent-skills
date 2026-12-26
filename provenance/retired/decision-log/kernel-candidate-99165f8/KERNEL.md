# Kernel Overlay — decision-log

The repository-controlled snapshot remains the semantic authority for this
canary package: record a durable decision, its options, evidence, rationale,
consequences, and revisit conditions. This overlay makes the record contract
explicit; it does not turn decision recording into planning, implementation, or
approval.

- Classification: `portable`; lifecycle: `canary`.
- Content integrity, projection, runtime availability, and behavioural evidence
  remain separate claims. Package completion does not refresh or replace
  existing canary behavioural evidence.
- The requested durable authority determines where a record may be written.
  Without explicit write authority, return a draft and its intended location.
- Do not manufacture owner consent, consensus, evidence, acceptance, or
  implementation status.

Repository policy and direct user instructions prevail over this package.
