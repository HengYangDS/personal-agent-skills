# Personal Agent Skills

This Git repository keeps the complete source for selected Skills maintained or adapted for this workstation. It is **not** the installed Skills directory, an upstream publisher mirror, or another installer. A package under `skills/` becomes usable only when an existing agent tool installs or links it for a named consumer.

## Find the right record

| Question | Read |
| --- | --- |
| What does this locally maintained Skill do? | `skills/<name>/SKILL.md` and its in-package references or scripts. |
| Why was this version selected? | `provenance/<name>/lineage.json` and the evidence linked there. |
| What may an agent change? | [`AGENTS.md`](AGENTS.md). |
| What is available to Codex now? | `codex debug prompt-input` and the actual installed Skill paths. |
| Which installed Apps, CLIs and IDE agent profiles are covered? | [`Dated Agent coverage`](provenance/agents-installed-2026-09-30.md), then verify the named native consumer. |

A local file-creation record does not prove that its ideas or content were originally written here. A same-name search result is a lead, not proof that it is the package this workstation used. Keep the complete original, license, and any host-specific changes separate in the package's provenance.

## Use the tools already installed

- The `skills` command is useful for finding and staging publisher packages. It owns only the packages in its own installation record; its listing is not an ownership certificate for every visible Skill.
- Skills Manager distributes selected packages from this repository or publisher Git sources to named agents. Its library is a managed copy, not proof of original authorship. The native default now selects the populated central library. Use `skills-manager-cli --json repo status` and `skills-manager-cli --json skills list`; resolve a deployed link and compare the default root with that physical library. For an explicit `--skills-root`, pass the resolved physical directory, never a directory alias.
- Codex plugins own their bundled Skills. Update or disable them through the native plugin manager, not by editing cache files or copying them into this repository.
- The installed native Notion plugin owns its four full workflows. Four duplicate standalone Codex links were withdrawn; their complete upstream packages remain recoverable in Manager without deployments. Do not restore duplicate older tool/OAuth guidance merely because a connector is unavailable. One native offline decision-draft task passed; online account and write-target authorization remain separate.
- For Hermes, `hermes skills list --source all` is the consumer inventory. Immediate folders under `~/.hermes/skills` omit hub and bundled entries. Keep Hermes-only packages with their native owner; a cross-agent reference-validator failure is an interoperability finding, not permission to edit vendor bytes.
- For OpenCode, the [native Skill search path](https://opencode.ai/docs/skills/) includes its own, Claude-compatible, and agent-compatible roots. The Manager deployment map records explicit links, not OpenCode's full physical catalog. On this host, native `permission.skill` defaults to deny and permits the Manager-selected OpenCode Skills plus OpenCode's built-in `customize-opencode`. `opencode debug skill` still lists physically discoverable but denied packages; capture its large output to a temporary regular file because piping can truncate it. When changing OpenCode projections, reconcile the native allowlist with Manager `deployed_to` in the same batch, then test one allowed and one denied native Skill call. Project `opencode.json` can override the global default; use the exact project `--dir` for task acceptance. The host policy is not restored by cloning this source repository.
- For Cursor, the [native Skill search path](https://cursor.com/docs/skills.md) also includes user-level Claude and Codex roots. Its explicit Manager links therefore do not bound what Cursor may discover. Check the effective names and host-specific instructions before assuming a Codex-only package is invisible or safe in Cursor; local path visibility is not a Cursor UI or task acceptance test.
- The installed Cursor 3.22.12 `cursor agent` wrapper would install a missing agent binary through a curl-to-shell script and may update an old one. Do not invoke it as a read-only discovery probe; resolve its separate installation owner before any CLI task test.
- Goose's native `goose skills list` reads compatibility roots. On this host, the selected architecture packages already resolve to the central full packages; redundant direct links are not a coverage improvement. Native listing and explicit loading still do not prove natural task benefit.
- Trae CN now has explicit central full-package links under its native `~/.trae-cn/skills` root. Its installed loader also has optional peer-product and `.agents` compatibility paths; the links are not an access filter, and live UI/model use remains unverified.
- The retired `agentic-skill-kernel` is historical recovery evidence, not an active Skills manager.

As of 2026-09-27, SkillsGate Desktop 0.7.3 failed an isolated write-safety check against this host's existing `$HOME/.agents/.skill-lock.json` installation record ([upstream issue](https://github.com/skillsgate/skillsgate/issues/30)). Do not let it install, update, or remove Skills here until an official release passes the same check. SkillAlchemy has not passed the local admission test. Neither problem calls for a local fork or patch.

## Add, update, or retire one package

1. Start from a real task and identify which agent will use the Skill. Search the installed catalog, relevant marketplaces, publisher repositories, aliases, and installation history; a missed search result is not proof that a source does not exist.
2. Read the complete candidate package at a known revision, including license, references, scripts, dependencies, and anything it might write or send. Prefer the publisher's unmodified package when it fits. Keep a needed host adaptation here with an explicit original and change record.
3. Preserve the current complete package before changing it. For a new or behavior-changing candidate, compare a representative task with and without it. Then check the installed agent, exact files, and rollback path. A format check or a shorter card alone does not prove task value.
4. Use the existing installer or Skills Manager for the selected consumer. Do not bulk-update, copy a whole Skill root into the library, or create another manager. Review every upstream change before applying it; Manager's `local` source status does not check the publisher for new releases.

A read-only agent sandbox may not constrain MCP server startup. Check the target repository before and after a consumer test, use an isolated test root where possible, and remove only exact test-owned generated residue. Do not call a run side-effect-free merely because its answer made no edits.

A short `SKILL.md` is a reason to inspect its source and task behavior, not a target length. Do not replace a full procedure with a summary to improve a static score. Do not install a same-name package until its actual ancestry, host fit, and task result are established.

## Recovery and history

On this host, official Skills Manager CLI 1.40.2 uses the existing populated state at `~/.skills-manager/external/library-0e7f75ac1f` and a physical `skills/` child. All 309 links were repointed without changing package bytes, modes, source identities, selected revisions or credentials. Native configuration lives in `~/Library/Application Support/skills-manager/repo-config.json`. The external-state namespace alias points to that same state, so canonical explicit commands and default commands share one database; the old `.local/share/skills-manager/library` path was absent at cutover. Another writer later recreated a partial old-root copy; it is preserved foreign state, not the default library. Prime and Kilo native package references were updated and their current catalogs verified. This does not prove already-running UI sessions reloaded.

For a new host, resolve destination paths rather than copy this host's absolute configuration or SQLite paths. A same-host library move may use an exact retained metadata preimage after a single-writer, native-lease cutover and repeated default/explicit acceptance. An expected `skills/` directory alias is not equivalent: it was rejected after metadata loss, while the later canonical physical-directory relocation and exact rollback passed.

The source Git repository and Skills Manager library have separate jobs. A Git clone of the Manager library restores package files but not local-source paths, deployments, account credentials, or agent settings. [`AGENTS.md`](AGENTS.md) describes the native, package-by-package rebind after restoring a source checkout. Verify file hashes **and modes**, then the actual consumer, before calling a restore complete. A same-machine Git bundle is not disaster recovery; do not claim an offsite backup without checking its actual destination.

The library's `deployment-targets.json` records the intended agent targets but does not deploy them. A 2026-09-28 isolated same-Mac remote-clone rehearsal restored 78 package IDs and 81 Manager links with native commands; it did not prove another physical host or an authenticated agent session. Six Git-source selected revisions required a separate no-force native rebind while the publisher heads still matched. If a publisher moves, retain the recovered package bytes and treat revision recovery as unresolved rather than silently upgrading.

Git records only the executable bit, not restrictive non-executable modes. [`provenance/restore-file-modes.json`](provenance/restore-file-modes.json) records the current `0600` exceptions with Git blob and SHA-256 identities. On a recovered source checkout, verify each listed file against that identity and apply only its recorded mode before the package-by-package Manager rebind. Do not chmod other files or claim exact mode parity from a Git clone alone.

Per-package history belongs in `provenance/<name>/`, not in this README. The former long, dated running log remains available in Git as `git show 1bf44dc:README.md`; its old counts and decisions are not today's installed state. Use native status commands and the cited task evidence for current claims.
