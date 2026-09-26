# Personal Agent Skills

This repository is the versioned source for selected locally maintained Agent Skills packages. It is not an installer, a host activation control plane, or a mirror of publisher-owned Skills.

## Package policy

- Keep a complete Agent Skills package at `skills/<name>/`.
- Record the observed source lineage in `provenance/<name>/`; a local creation record does not prove independent intellectual originality.
- Do not copy publisher-owned packages here as locally authored source. Use their pinned upstream commits and official installation path instead.
- Treat the runtime Skill root as a checked projection. Before changing it, verify its exact preimage, preserve rollback bytes, evaluate a representative task, and check a fresh consumer.
- No automatic host write, credential handling, or remote publication is authorized by this repository.

## Historical-only captures

The `provenance/` directory also retains first successful local Add captures for 46 Codex user Skills that were still short on 2026-09-26. These are **not** admitted `skills/` source packages. Each `lineage.json` binds the archived Add record, captured file hashes, and then-current short-card hash while explicitly leaving upstream originality and later revisions unresolved. Do not install from this queue without package-specific source review, real-task comparison, rollback, and consumer acceptance.

A [dated review](/Users/yheng/.codex/visualizations/2026/09/26/skills-convergence/originally-short-local-source-audit-2026-09-26/decision.md) found 12 first Add packages that were already short and single-file; no version longer than 10 lines appeared in the selected optimizer backups. The current seven-line cards differ from those captures, so task impact and source selection remain open; none was automatically replaced.

## Publisher and external-source leads

The `provenance/` directory also records 16 immutable publisher-package counterparts and two externally related historical Skills that remained short on 2026-09-26. These entries contain pinned identities, file hashes or historical source evidence, aliases, and exact active preimages; they do **not** copy publisher packages into `skills/` or claim the current short cards descended byte-for-byte from those packages. A default-branch update check is only a dated lead, never automatic admission or installation.

`review-animations` is a pinned host adaptation of `emilkowalski/skills`, not a locally authored package. Its upstream revision, MIT license, adaptation recipe, prior runtime bytes, and fresh Codex CLI readback are recorded under `provenance/review-animations/`. Its installed Codex package passed reference validation and a bounded code-review task; Desktop reload and rendered-motion acceptance remain unverified.

The current `openai/skills` publisher counterparts for `playwright-interactive` and `screenshot` are retained as immutable source leads, not copied unchanged into Codex. The former requires removed `js_repl`; the latter has macOS permission/escalation guidance that needs host review. Their current short cards remain untouched while package-specific host and task acceptance is held.

## Kernel-overlap preservation

Eight nonshort active Codex packages had exact entrypoint or full-package overlap with the archived `agentic-skill-kernel` checkout. Their active bytes, repository source snapshots, and candidate variants are retained under `provenance/<name>/` before any Kernel retirement. This is evidence transfer, **not** a claim that Kernel authored or admitted them, or that the personal repository's `skills/` directory now owns their runtime behavior. Package-specific value, original publisher identity, consumer use of `KERNEL.md`, and supported ETHOS de-adoption remain separate decisions.

## Current packages

- `automation-governance` is sourced from the first successful local Add capture. One isolated decision simulation showed safe parity; no live scheduler or broad benefit is asserted.
- `capability-admission` is restored from a captured pre-optimizer local version. Its historical files and source classification are under `provenance/capability-admission/`. Format and one same-task comparison were checked; broader task benefit remains unproven.
- `local-provenance-index` is sourced from a later full local capture following an earlier local Add. The captured versions are under `provenance/local-provenance-index/`. Two isolated tasks showed mixed outcomes; no broad net benefit is asserted.
- `quant-data-lineage` restores a captured local entrypoint with a task-grounded lineage guard. One metadata-only repository case showed mixed detail quality; no general net benefit or publisher-original claim is asserted.
- `prompt-harness` restores the first observed local two-file package. A current evaluation-design case favored a smaller next test; static-grade pressure showed safety parity, not general task benefit.
- `weekly-local-ops-sweep` restores a captured full local procedure with one explicit-bucket clarification. Two isolated local-file tasks improved triage while preserving read-only safety; broad benefit and publisher originality remain unproven.
- `technical-writing-architect` reconstructs a three-file historical local package. A template-driven fixture improved maintenance structure, while a current source-repository drafting task showed safe parity; general gain and publisher originality remain unproven.
- `meeting-doc-writer` restores a historical three-file local capture. Two bounded task comparisons showed safety parity and a usable template path, not a general output gain or publisher-original claim.
- `knowledge-distillation-writer` restores a historical three-file capture with one source-mapped owner clarification: a repository is not a named person. The original candidate failed that distinction once; the adapted candidate passed main and template cases.
- `research-synthesis-writer` restores a historical three-file research-brief capture. Its tested brief better bounded dated evidence; a GitHub same-name academic-writing Skill is a different package, not a proven source.
- `ship-checklist` restores the exact two-file first observed local Add instead of a later seven-line card. Two earlier task cases showed safe parity, and a fresh Codex CLI consumer read the installed package and kept local handoff distinct from remote or whole-goal completion. The Add event and limited upstream search do not prove independent originality or general task benefit.
- `docs-whisperer` restores the exact two-file first observed local Add instead of a six-line card. A real-document comparison showed safe parity, and a fresh isolated-document Codex CLI task read the installed package and proposed a source-grounded README correction. A direct source-repository CLI run timed out, so no direct-repository acceptance or broad task gain is asserted.
- `issue-gardener` restores the exact two-file first observed local Add after two bounded issue-triage cases showed safe parity. Its installed Codex CLI consumer directly read the package and kept a real lock-compatibility issue open. Independent authorship, broad task benefit, and Desktop reload remain unproven.
- `screenshot-qa` restores the exact two-file first observed local Add after two bounded reviews of existing Archify screenshots showed safe visual-evidence parity. A fresh image-bearing Codex CLI consumer directly read the installed package, preferred the better-contained revision, and bounded its claim to visible pixels. Independent authorship, broad perceptual accuracy, and Desktop reload remain unproven.
- `onboarding-map` restores the exact two-file first observed local Add after two repository onboarding cases showed safety parity and a more accurate source-versus-admission boundary. A fresh Codex CLI task directly read the installed package and produced a written, source-grounded first-hour path. Independent authorship, general quality, Desktop reload, and the cause of that run’s high latency remain unproven.
- `migration-buddy` restores the exact two-file first observed local Add after two bounded migration cases showed safety parity and no default compatibility shim. A fresh text-only Codex CLI task directly read the installed package and kept the SkillsGate, ETHOS, and Forge stop conditions; independent authorship, Desktop loading, and general task benefit remain unverified.
- `code-review` restores the exact one-file first observed local Add after a real SkillsGate lock-helper defect review and a clean metadata-diff control showed safety parity. A fresh text-only Codex CLI task read the installed package and reported the observed v3-loss path, while clearly labeling an untested parse-error risk. The active short card also found the main defect; independent authorship, Desktop loading, and general benefit remain unverified.

- `decision-log`, `ponytail-review`, and `spec-aligner` are source-selected from active full packages after isolated with/without-`KERNEL.md` task comparisons. Their nonstandard overlay bytes remain in provenance. On 2026-09-26, their Codex user-Skill projections matched the source bytes and fresh Codex CLI tasks directly read the installed entrypoints. One path-reporting `spec-aligner` prompt chose a weak guidance owner; two path-neutral replays chose the maintained audit procedure, with one directly reading the installed Skill. This is prompt-sensitive task evidence, not a confirmed source defect or general task-quality acceptance. The three Claude Code physical projections now match the selected two-file sources after exact `KERNEL.md` backup and removal; fresh read-only Claude Code 2.1.283 tasks listed and exercised each Skill with bounded safety parity. Existing Desktop and already-running Claude sessions, nonstandard sidecar readers, and general task benefit remain unverified. See the [Codex consumer verdict](/Users/yheng/.codex/visualizations/2026/09/26/skills-convergence/kernel-overlay-strip-poc-2026-09-26/installed-consumer/verdict.json) and [Claude consumer verdict](/Users/yheng/.codex/visualizations/2026/09/26/skills-convergence/kernel-claude-overlay-consumer-2026-09-26/verdict.json).

This repository is local-only. No distribution license or remote publication is asserted.
