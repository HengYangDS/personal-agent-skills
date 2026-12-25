# Personal Agent Skills

Use the original Skills Manager to keep one central library and choose which Agents receive each complete Skill. This repository owns selected maintained sources and their provenance. Native plugins and independently installed tools keep their own owners.

For daily work, [find a selected Skill](#task-selected-capabilities), [inspect its complete source](#use-the-installed-native-owner), or [maintain one package](#add-update-or-retire-one-package). Current versions, selections and unfinished acceptance belong to the [consumer inventory](provenance/agents-installed-2026-09-30.md), not this guide.

## Find the right record

| Need                              | Open                                                                                                                                             | Use it for                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Choose a Skill for a task         | [Task-selected capabilities](#task-selected-capabilities)                                                                                        | Find a narrow procedure already selected for your Agent               |
| Browse the installed collection   | [Current local HTML/PDF receipt](provenance/agents-installed-2026-09-30.json#/native_20261104_current_local_Skills_reference_and_exact_closeout) | Read the dated catalog; check live selections in Manager              |
| Inspect procedure and resources   | `skills/<name>/SKILL.md` and the complete package                                                                                                | Load instructions, references and helper limits                       |
| Verify publisher and adaptations  | `provenance/<name>/lineage.json`                                                                                                                 | Separate original content, maintained changes and unresolved ancestry |
| Change installation or deployment | [AGENTS.md](AGENTS.md) and original `manage-skills`                                                                                              | Preserve IDs, notices, explicit choices and recovery                  |
| Check accepted or unfinished work | [Facts](provenance/agents-installed-2026-09-30.md#facts) and [Next actions](provenance/agents-installed-2026-09-30.md#next-actions)              | Find the existing owner, evidence and next permitted action           |

Library presence, deployment, complete reading, useful task results and natural triggering are different states. A deployment count does not prove a running Agent has loaded a Skill. An import or `local` label does not prove local authorship.

## Check operational Markdown

From this checkout, run:

```bash
deno task fmt
deno task check
deno task test
```

The [declared tasks](deno.jsonc) use original Prettier on the same explicit owned files, with width 100, preserved prose wrapping and ambient configuration disabled. Publisher Skills, shared references, captured originals and generated evidence are excluded. Do not format them to satisfy this guide.

The [real-file regression](tests/markdown-spacing_test.ts) covers structural spacing, unchanged second-pass output, refusal without mutation and owned-process deadlines. Its current acceptance is macOS/POSIX, not Windows or detached processes. The [source contract regression](tests/source-contract_test.ts) checks that every package carries a parsing `provenance/<name>/lineage.json` and that no two packages share a frontmatter name.

## Original Python Playwright runtime

Python Playwright belongs to its original UV tool environment on the Homebrew Python 3.12 line. Resolve its destination environment before using a publisher's Python export example:

```bash
uv tool dir
playwright --version
```

Use that environment's `bin/python3`, not a guessed default interpreter. Keep project locks, default Python and global PATH unchanged. The [original qualification](provenance/hengyangds--capability-admission/diagram-design-20261013/receipt.json) records the installation gap and accepted runtime.

An export that executes can still lose labels, style or layout. The [recorded cross-renderer export](provenance/hengyangds--capability-admission/diagram-design-20261013/results/export-20261018/acceptance.json) failed visual fidelity. Use the renderer's supported canonical export and review the actual output; do not add a converter to conceal that failure.

## Headless Office rendering

Use the complete original Office helpers for their declared create/read operations. For native
LibreOffice export or recalculation, its supported `-env:UserInstallation` selects an owned
temporary profile without changing the user's existing profile. Keep the interpreter and
installation owners unchanged; do not patch a publisher helper to add that option.

Before a bilingual export, resolve the destination's installed Fontconfig configuration with
`fc-conflist` and verify the intended font with `fc-match`. Bind the confirmed `FONTCONFIG_FILE`
to that invocation only. The [native Office qualification](provenance/hengyangds--skill-stack-doctor/Office2-native-render-and-name-20261104.json.gz)
records a default export whose Chinese text was extractable but visually missing; selecting the
existing Homebrew configuration restored embedded CJK fonts and the actual six rendered pages.
No font installation, global setting, vendor patch or replacement renderer was needed.

Inspect the actual PNGs, not only extracted text. Verify recalculated cells against independent
expected values, retaining the formulas and original input. This journey qualifies those artifacts,
not automatic Skill triggering, running-session availability or every template and locale.

## Use the installed native owner

Read the complete installed `manage-skills/SKILL.md` before a package change. Run its resolver and use the printed executable. An incomplete App-published stamp/binary pair returns `BRIDGE_BROKEN`: stop rather than selecting a different binary.

For the app's configured library, follow the [Manager database and package-root checks](skills/hengyangds--skill-stack-doctor/SKILL.md#workflow) before using these examples.

These examples use the executable resolved on this host. Run the resolver again on another destination.

```bash
/Users/yheng/.skills-manager/bin/skills-manager-cli --json repo status
/Users/yheng/.skills-manager/bin/skills-manager-cli --json agents list
/Users/yheng/.skills-manager/bin/skills-manager-cli --json skills show technical-writing-architect
```

These operations read native metadata and the selected full Markdown body; they do not deploy a package. Parse `--json`, nonzero exit codes and structured stderr. Do not infer content availability from a link alone.

For GUI detail inspection, use the supported command palette described in the complete installed `skill-stack-doctor`. A sortable card can contain Update or deployment actions. Opening an inactive App can also trigger import backfill; use the CLI for an unattended inventory. Preserve the user's view and focus.

## Check complete maintenance sources

Prefer the author's complete official Git package when it includes all required instructions, resources and applicable notices. Verify exact and similar names against full content and history. A marketplace URL helps discovery; it does not establish publisher identity.

Check latest stable publisher content separately from the selected branch or pin. A native revision check can report no change while a different stable release exists. Keep a maintained distribution only for a demonstrated packaging, integration or continuity need; a `skills.sh` binding is not inherently incorrect.

Keep licenses and notices from shared parent directories. An update with `held_back_removals` leaves the old package unchanged: preserve the listed paths rather than forcing deletion. [Manager Issue 572](https://github.com/xingkongliang/skills-manager/issues/572) was closed as not planned on 21 October 2026. The maintainer [recommends package-local publisher notices](https://github.com/xingkongliang/skills-manager/issues/572#issuecomment-6317126267); preserve existing notices and the removal guard rather than wait for an automatic ancestor-copy feature.

For an owned package or justified adaptation, maintain changes here, retain publisher originals, publish the complete source, then update the same Manager ID. Hindsight, OpenMontage and REA retain their native source owners. Agent Memory is retired; use the [current cold-source pointer](provenance/agents-installed-2026-09-30.md#current-checkpoint), not its former active root. Do not edit central publisher content in place: an update can silently overwrite surviving paths.

For large public JSON evidence, use the current original Context Mode file contract:
`ctx_execute` with `language: "python"` and `file` set to the exact absolute input.
The subprocess receives that path as `CTX_FILE`; bind the repository working directory
explicitly and print only the selected answer. Earlier `ctx_execute_file` and
`FILE_CONTENT` instructions describe the 1.x contract, not the current 2.x tools.
Read Skills, required references and content to edit in full. Neither truncation nor
a token score authorizes shortening a publisher package.

The current inventory's `next_actions` is an array of strings. Qualify that shape
before selecting a complete action; `Object.keys(action)` would enumerate its
characters. For `provenance/agents-installed-2026-09-30.json`, pass this code to
`ctx_execute` with its exact absolute `file` path:

```python
import json
import os
from pathlib import Path

path = Path(os.environ["CTX_FILE"])
os.chdir(path.parent.parent)
inventory = json.loads(path.read_text())
actions = inventory["next_actions"]
if not isinstance(actions, list) or not all(isinstance(action, str) for action in actions):
    raise TypeError("Expected next_actions to be an array of strings")
print(json.dumps({"action_count": len(actions), "selected_action": actions[6]}, indent=2))
```

An auto-index pointer for oversized stdout does not establish execution failure.
Correct the derived output shape before diagnosing the service. This recipe's
actual-input and invalid-shape acceptance is in the [caller correction](provenance/agents-installed-2026-09-30.json#native_20261105_context_mode_caller_shape_and_bounded_original_answer).

The [current 2.x consumer receipt](provenance/hengyangds--capability-admission/context-mode21-current-consumer-20261105.json)
qualifies this file route, native ancestry, batch execution and indexed-output retrieval.
A project-outside-path refusal is an isolation boundary, not permission to broaden
access; use an already-permitted bounded native read when necessary. Retained-index
continuity, same-connection withdrawal/recovery and model benefit remain separate gates.

## Add, update or retire one package

1. Name the real task, intended Agent and existing package owner. Check that a built-in tool or selected Skill does not already meet the need.
2. Read the complete fixed source, resources, notices, dependencies and effects. Compare upstream changes with the current full preimage; preserve IDs, source bindings, choices, foreign siblings and rollback.
3. Preview the native operation. Missing content needs complete-source and recovery acceptance; a new workflow also needs a useful task and relevant failure controls. Popularity is not that evidence.
4. Apply only the admitted change through the printed original Manager executable. Installation defaults to library-only. Explicit `skills deploy <reference> --agent <key> --dry-run` previews an additive projection; `skills undeploy` withdraws it without removing the central package.
5. Reconcile the affected consumer's native references, exports and stricter policies. Verify complete reads, withdrawal refusal and exact restoration. Update the existing `deployment-targets.json` and finish publication/readback and exact cleanup in the same batch.

For updates, `skills check <reference>` probes the selected source and `skills update <reference>` applies it. Review complete changes first; do not use `update --all` as a substitute for source and notice qualification.

For an imported/local package with a verified upstream, use `skills set-source <reference> --git-url <url> --subpath <path> --dry-run`. When this repository is the source, list the committed tree first (`git ls-tree -r --name-only <commit> -- skills/<name>`) and confirm `SKILL.md` sits directly under the bound subpath: copying into an existing package directory nests it one level down, and the dry run then compares the wrong content. A content-identical binding can retain the ID and choices. A changed source requires its separately authorized full replacement and rollback; do not force it or remove/reinstall to evade the guard.

Keep installation, preset membership and deployment separate. Presets organize reusable groups. Legacy exclusive sync/apply is not the daily owner of independent Agent choices. Removing a package deletes its central copy and managed projections; withdrawing one Agent is the smaller operation.

## Task-selected capabilities

Filter the original catalog by the actual Agent and task, then read the selected complete entry and its required resources:

```bash
/Users/yheng/.skills-manager/bin/skills-manager-cli --json skills list --deployed-to codex --tag writing
```

Use the relevant native Agent key from `agents list`. Tags classify work; they do not deploy or rate quality. The current native filter and complete-read journey is linked from [Facts](provenance/agents-installed-2026-09-30.md#facts).

- Software and domain work: `domain-modeling`, `codebase-design` and the relevant engineering, review or testing procedure. Keep `improve-codebase-architecture` manual-only.
- Technical documents: `technical-writing-architect`; use the document-specific specialist for an analysis, incident, changelog or research result.
- Existing English/Chinese prose: `humanizer` or `humanizer-zh`. Preserve facts, qualifiers and the author's voice; neither proves authorship or detector evasion.
- Diagrams: `archify`, `diagram-design` or `mermaid-design-review` according to the requested format. Load the real source and inspect the render; routine maintenance needs no diagram.
- Presentations/PDF/video: the permitted native artifact Skill, or the selected standalone media procedure. Rendering and playback quality have their own acceptance.
- Data and quant work: the selected source/contract procedure; use `quant-experiment-admission` before real-market or live-pilot conclusions.
- Computer use: the actual authorized native Cua surface. An installed driver does not grant input, capture, authentication or foreground takeover.
- Memory: the native memory/plugin owner. A Skill describing it does not prove retention or serving health.

Use MECE for responsibilities, defaults and uncovered needs, not to rewrite publisher paragraphs. SSOT names the owner of each fact. DRY removes independently maintained duplicate knowledge or execution logic; complete publisher copies, notices, exports and recovery can legitimately repeat bytes.

HumanLayer `show-me` and ADHD workflows stay opt-in. Preserve manual-only and disabled choices, including withdrawn Hermes projections where its native policy cannot enforce them. Natural selection and actual running-session refresh require evidence beyond complete reading.

## Ecosystem decisions

The [current primary/backup decisions](provenance/agents-installed-2026-09-30.md#current-choices-and-reasons) own tool selection. Compare the same real task, source, permissions, lifecycle and operating burden for each candidate. A named backup is not ready failover until its exact takeover passes.

### Original Skills Manager GUI/CLI

Selected Skills primary: one central library, source metadata, explicit Agent deployments, GUI and marketplace. Use its original CLI for maintenance and retain the user's App/backup choices.

Manager does not automatically finish Hermes reference and warm-command transactions. [Current consumer acceptance](provenance/agents-installed-2026-09-30.md#actual-hermes-updatewithdrawalrefusalrestoration-and-manager-complete-body-gui) names the accepted GUI/read scope and remaining limits.

### jiweiyeah/Skills-Manager

Retained earlier alternative, not the selected backup, installed or ready takeover. Its recorded local-link lifecycle passed, while broad adoption, repeated init, identity migration and trust limits prevent promotion. Magpie is the selected consolidated alternative under the current decision.

Do not remove the incumbent or silently strip quarantine to make a candidate work. Reopen only for a relevant changed requirement or supported remedy.

### SkillsGate

Retired because it added overlapping writes without demonstrated configured marketplace benefit. Preserve its dated recovery evidence.

Its retirement does not authorize a new installer, another writer or blanket deletion of unrelated state.

### SkillKit / cc-skills

SkillKit is not the selected replacement; recorded nested-source update/withdrawal failures remain. The user deferred cc-skills.

Use the existing Manager rather than install another management stack for feature counts.

### ToolHive Studio

Deliberately retired. Do not reinstall or keep a pending cutover to it. Preserve OrbStack and shared Docker.

Current MCP execution belongs to MCPorter and affected native services/clients; this is not an accepted unified GUI/marketplace.

### ContextForge / Obot / MCP alternatives

No additional MCP runtime or GUI manager is admitted by default. Preserve Skills Manager and the current native MCP/service/configuration owners. **Toolport is retired from the workstation plan**, not a pending trial, installation, production owner or ready failover. Its documented runtime controls did not demonstrate a necessary incremental benefit over the existing complete architecture. The [retirement receipt](provenance/agents-installed-2026-09-30.json#native_20261027_Toolport_retirement_and_exact_generated_state_cleanup) records exact released-state cleanup and preserved historical evidence. Before any further candidate operation, identify a required capability the existing complete architecture cannot supply and qualify a useful exact-consumer benefit, permissions, recovery and total upkeep. Marketplace discovery alone does not require a permanent gateway. The [current necessity decision](provenance/hengyangds--capability-admission/management-comparison-20261022.json#management_necessity_20261027) keeps unified GUI/catalog and all eight outcome groups open.

The historical Claude task remains bound to 2.3.0; [official stable 2.3.1](provenance/agents-installed-2026-09-30.json#native_20261027_Toolport231_stable_source_and_preserved_Magpie_boundary) has a source review and narrow original headless retained-state/read/quarantine acceptance. [The one original hidden GUI read](provenance/agents-installed-2026-09-30.json#native_20261027_original_Toolport_GUI_and_UV_cache_qualification_and_exact_closeout) timed out without catalog navigation. [The subsequent authorized foreground trial](provenance/agents-installed-2026-09-30.json#native_20261027_management_necessity_reassessment_and_temporary_GUI_closeout) reads only initial Clients; catalog navigation, human argument approval and exact foreground duration remain unqualified. The temporary stages and generated Cache/WebKit residue are absent; complete public originals remain with the management comparison. Keychain and unrelated native state are not cleanup targets. No Toolport GUI or installation operation remains pending; retirement is not acceptance of its unproved capabilities.

ContextForge 1.1.0 lost backup status after two actual descriptor/recovery failures. Obot remains a source-qualified unified/shared-service alternative. The [current comparison and public results](provenance/hengyangds--capability-admission/management-comparison-20261022.json) separate original SDK tests, one actual Claude Code read task, required GUI/catalog acceptance, argument consent, schema updates, secret isolation and recovery. Toolport and the direct server both completed that task; this does not prove an advantage. Reopen closed failures only for a relevant supported change.

### Magpie

The selected consolidated alternative is [yetone/magpie](https://github.com/yetone/magpie), not only a model gateway. Its complete Skills sources, Git updates, Agent selections, native backup and web MCP Registry passed fifteen original public fixture checks on 0.1.1322. Production takeover remains deferred: even that version's `magpie library` changed a synthetic legacy model-provider field. The [dated 0.1.1549 source review](provenance/agents-installed-2026-09-30.json#native_20261026_Magpie1549_changed_native_startup_and_protected_session_boundary) finds that Library still passes through model migrations. GUI startup still maintains models/sessions and starts guarded automatic Mac App reopening for an exhausted account routed through Magpie. This is source behavior, not an observed restart or unconditional effect. The [current official channel observation](provenance/agents-installed-2026-09-30.json#native_20261026_Magpie_official_Stable_Every_channel_and_Library_only_boundary) separates the product's Stable feed from Every and GitHub latest; both reviewed main sources retain the Library-only preservation gap. No channel setting, current binary or GUI was executed, and no production configuration changed.

Keep Skills Manager as the sole operating Skills owner. Magpie's name/source schema and visual groups do not establish lossless migration of the current IDs, tags, aliases and native policies. The incumbent has one empty Default preset, so do not invent a nonempty preset-migration requirement. Reopen only after a supported safe Library-only boundary and exact source/selection/consumer recovery qualify; do not create a wrapper or another live library.

[Official Issue 3291](https://github.com/yetone/magpie/issues/3291) requests that Library-only boundary with a public reproduction. It is open, not an implemented remedy; the existing comparison owns its complete readback and next action.

MCPHub is no longer the selected backup: reviewed manager-environment inheritance and connected-takeover limits remain. MCP Switchboard has an original dependency advisory; MCPX's fixed control-plane documentation is beta with unresolved stable/version and OSS/paid boundaries. Do not patch dependencies or reintroduce retired tools to promote them.

1MCP is not selected after connected withdrawal failed. MCP Linker is a narrower GUI/catalog pilot, not proven production takeover; some sync/tool-policy features remain paid. Full comparisons and exact limits stay in [the MCP outcome](provenance/agents-installed-2026-09-30.md#complete-mcp-results-consent-and-lifecycle).

### CC Switch

CC Switch **4.0.21** is now installed through its original Homebrew owner; [current installation/source and native-launcher observation](provenance/hengyangds--capability-admission/management-comparison-20261022.json#cc_switch_4021_current_native_and_supported_launcher_observation) does not yet qualify GUI, credential or production-client recovery. The dated **4.0.20** assessment supplies central complete Skills, Git/skills.sh discovery, hash updates, backup and client matrices. The [current fixed-source correction](provenance/hengyangds--capability-admission/management-comparison-20261022.json#cc_switch_4020_native_contract_delta) confirms thirteen App types but eleven Skills flags, including the newly supported Oh My Pi. The original Manager still has nine selected consumer classes and 152 pairs without corresponding Skills columns; these counts describe migration scope, not active demand or runtime availability. Keep the earlier ten-class/162-pair assessment as dated history.

The [subsequent caller-error record](provenance/hengyangds--capability-admission/management-comparison-20261022.json#cc_switch_4021_native_gui_caller_error_closeout) corrects the no-launch boundary: selecting the inactive App through Cua started the real App in the background. It was quit; startup store and credential effects remain unproved. No import or sync control was operated. Do not repeat that launch or claim GUI acceptance. Complete selected public sources remain at their verified fixed official Git blobs; private state is not a cleanup input.

The assessed 4.0.20 release migrates database schema **22 to 23** and documents an automatic pre-migration backup. An older App alone is not rollback. Exact existing-store migration, backup-and-return and current GUI acceptance remain unqualified; do not launch or resync against production selections merely to inspect the interface. The assessed 4.0.20 direct-sync source guards Pi/Omp/MiniMax/Antigravity/Kimi destinations; that conditional excludes Claude/Codex/Hermes. This is a scoped source risk, not proof that every installation path overwrites data.

Skills ownership, MCP configuration and MCP runtime governance are separate responsibilities. CC Switch can provide configuration without owning Skills, and can complement a gateway; its next-start toggles are not live-call revocation. Compare those combinations as well as one-App solutions. Keep it outside production write paths until its exact migration, foreign-state preservation, consumer agreement and rollback qualify. An extra GUI is not automatically waste, and fewer windows do not establish a better outcome.

### SkillAlchemy

Uninstalled. Its retained stable-source PoC failed format/prerequisite requirements and did not establish useful creator-versus-creator benefit.

Do not promote unreleased master as stable or introduce it merely to automate local rewrites.

### SkillOpt

Deferred until a measured recurring failure warrants a bounded trial. It optimizes strategies, not source or deployment management.

A trial needs the fixed authorized model/endpoint, reviewed tasks, independent unexposed cases and rollback. No private-history harvesting, scheduler or short-card rewrite follows.

### Property-based testing and other modern sources

Use task-fit pilots instead of bulk installation. A nonvacuous property needs an independent oracle and a real failure case; diagnostics and static grades are not model-task acceptance.

Cisco scanning, `plugin-eval` and `prompt-harness` are on-demand aids. Preserve their effect boundaries and closed budgets. The [evaluation rules](provenance/agents-installed-2026-09-30.md#evaluation-rules-and-primarybackup-decisions) and complete historical README retain source portfolios, examples and losing-candidate evidence.

## Complete publisher distribution sources

Read each package's existing lineage and the full original before an update. Preserve exact resources, shared notices, modes and necessary reversible adaptations.

The historical source tag and recovery demonstrations do not select today's pin. Current source bindings and official-content obligations belong to the native Manager and [source outcome](provenance/agents-installed-2026-09-30.md#complete-useful-skill-sources).

## Recovery and acceptance

Resolve destination HOME, checkout, physical library, installation owner and actual reader. Restore configuration separately from credentials. Keep destination models, comments, stricter policies, disabled choices and native extras.

Rebind local packages individually without sync; restore exact selected Git bindings with no-force preview/apply. Preserve full package preimages, notices, custom definitions, preset metadata and restrictive modes from the physical library's `deployment-targets.json` and [restrictive-mode record](provenance/restore-file-modes.json).

A clone restores files, not runtime availability. On each affected consumer, verify complete reads, withdrawal refusal and exact restoration. Hermes requires exact selected profile-relative references, the original complete-state writer and an effective supported command refresh; current Desktop warm refresh remains unproved. Qwen remains intentionally unused.

Dependency, plugin, service, model and GUI recovery have distinct owners. Do not restart a user session, reset a live cache, widen access or copy secrets to hide a failed lifecycle. Isolated native recovery is required; another physical/offsite host is not.

## History and housekeeping

The [complete prior README](https://github.com/HengYangDS/personal-agent-skills/blob/daec1c5a17c392775cacf55c4cca326233942d4a/README.md) preserves every former paragraph, reference, source portfolio, failed result and recovery qualification. Current operations follow [AGENTS.md](AGENTS.md) and the consumer inventory. Historical commands are evidence, not instructions to rerun.

Classify durable evidence, active owned state, foreign/unknown state and proved disposable residue before cleanup. Keep complete originals and uniquely consumed recovery at their existing owner; delete only exact authorized disposable objects after holder and preservation checks.

Kernel, Goose, SkillsGate, ToolHive and old Docker Desktop data have dated retirement evidence in [the closeout outcome](provenance/agents-installed-2026-09-30.md#exact-local-and-remote-closeout). Preserve OrbStack, native application roots, user windows, models, credentials and foreign work. Retired recovery is not a live manager.

Review after about sixty minutes of active work and before closeout in the existing task context. If work yields no meaningful progress, change the approach. This is an execution habit, not a scheduler, notification or proof that every running Agent has loaded the rule.
