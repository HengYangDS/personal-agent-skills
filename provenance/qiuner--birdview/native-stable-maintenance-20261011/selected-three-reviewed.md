# Skill compatibility audit

Generated: 2026-10-11T09:14:51.125Z

## Human conclusion: reviewed

Scoped current-source review of three already-selected capabilities, not a whole-workstation audit or measured natural-trigger benchmark. All three full SKILL.md bodies were read. The principal risk is overlapping ownership of the same requested diagram or plan, not duplicate names. Preserve one semantic source and one user-requested output; do not start a map merely to discuss or maintain a Skill. Host instructions and untested running-session discovery remain outside the native evidence validator.

Discovered skills / files cited / relationships: 3 / 3 / 3

Conclusions apply only to the stated scenarios. Discovered does not mean active; citations do not prove all combinations were reviewed.

## Relationships

Reviewer / reviewed at: Current Codex source review / 2026-10-11T09:14:51.035537+00:00

### archify / mermaid-design-review: ordered

- **Scenario:** The user supplies an existing Mermaid diagram and asks for faithful rendered review; a separate interactive presentation is optional, not assumed.
- **Impact:** Invoking Archify conversion first could replace the editable Mermaid source with another format and make rendering or visual-fidelity acceptance ambiguous.
- **Why:** The Mermaid workflow explicitly preserves .mmd and its actual inspected render. Archify deliberately authors fresh typed JSON from Mermaid meaning rather than rendering Mermaid styling. Both are useful when their output ownership is separated.
- **Recommendation:** Run Mermaid Design Review for the requested source and inspected SVG/PNG first. Use Archify only when the user also requests the separately labeled interactive presentation; preserve all source relationships and report its independent verification.
- **Confidence (agent estimate):** high

**Evidence:**

- archify (.agents/skills/archify/SKILL.md): Read Mermaid for topology and meaning, then author fresh Archify JSON; do not mechanically render Mermaid styling.
- mermaid-design-review (.agents/skills/mermaid-design-review/SKILL.md): Keep the editable \`.mmd\` as the semantic source and inspect the actual render before approval. Archify or a hand-authored visual can be a separate presentation artifact, never an assumed Mermaid-equivalent replacement.

### birdview / archify: ordered

- **Scenario:** The user asks to optimize real software module boundaries, review the proposals and optionally present the accepted architecture.
- **Impact:** Independent concurrent authoring would duplicate maps or confuse the reviewed proposal with a implemented or approved design.
- **Why:** Birdview owns source-grounded architectural review and displayed-plan confirmation in this scenario. Archify owns a typed presentation artifact and its own automated or requested visual gates; its successful rendering cannot grant implementation approval.
- **Recommendation:** Use one Birdview review as the semantic owner. Do not run a second default full-project mapping workflow or create Archify output unless the user requests that extra presentation. Keep proposal, user approval, implementation and artifact checks distinct.
- **Confidence (agent estimate):** high

**Evidence:**

- birdview (.agents/skills/birdview/SKILL.md): For requests to optimize architecture, review module boundaries or find architectural refactoring opportunities, follow \[review-architecture.md\]\(references/review-architecture.md\) directly instead of the default full-project mapping workflow below; naming Birdview is not required.
- birdview (.agents/skills/birdview/SKILL.md): The initial request to build/fix something or enable auto mode is not confirmation of a plan the user has not seen.
- archify (.agents/skills/archify/SKILL.md): Create an interactive HTML diagram from typed JSON. Static output is the default; enable motion only when requested.

### birdview / mermaid-design-review: compatible

- **Scenario:** The user wants an existing Mermaid diagram reviewed for faithful rendering and appearance, without requesting architecture optimization, module-boundary review or another map.
- **Impact:** No second architecture map is required; unnecessary Birdview activation would add work and an unrequested artifact.
- **Why:** The task is owned by the Mermaid review route. Birdview preserves on-demand activation and explicitly says ordinary edits or discussion about the Skill do not request its review route. Compatibility is conditional on honoring that declared scope and host instructions, not proof of automatic selection.
- **Recommendation:** Use Mermaid Design Review alone for that request. Invoke Birdview only if the user separately expands the task to architecture evaluation or an evidence-linked map.
- **Confidence (agent estimate):** high

**Evidence:**

- birdview (.agents/skills/birdview/SKILL.md): Ordinary local refactors and discussion about implementing the skill do not request a review.
- birdview (.agents/skills/birdview/SKILL.md): Merely discussing the skill does not request a map.
- mermaid-design-review (.agents/skills/mermaid-design-review/SKILL.md): description: Use when authoring, converting, or reviewing a Mermaid diagram whose rendered semantic fidelity and visual quality matter.

## Skills not yet semantically reviewed

All discovered files are cited; this does not establish compatibility of every pair.

## Inventory flags (not semantic conflicts)


## Scanned roots and limitations

- /Users/yheng/projects/personal-agent-skills/build/runtime/work/birdview-stable-040-20261011/selected-trigger-pilot/.agents/skills

Only discovered SKILL.md files are covered. Host-injected rules, referenced documents and undiscovered locations require separate inspection. Quotes and digests are validated; semantic conclusions remain AI judgments. No skill configuration was changed.
