---
name: skillshare-implement-feature
description: Use when implementing Skillshare Go features from a spec or description, including new CLI commands, flags, internal packages, tests, dual global/project behavior, or mutating commands that need oplog instrumentation.
---

# Skillshare Implement Feature

Implement Skillshare features with a test-first workflow. The input is a spec file path or a short feature description.

## Scope

- Write Go code and tests for Skillshare.
- Do not update website docs or changelog here; use the relevant documentation or release workflow after implementation.
- Read `references/skillshare-patterns.md` when the feature touches command structure, dual-mode behavior, TUI output, server endpoints, oplog instrumentation, or E2E runbooks.

## Workflow

1. Understand requirements.
   - If the input is a file path, read it and extract acceptance criteria, edge cases, and affected packages.
   - If the input is a description, search existing code for related behavior, identify the package to extend, and confirm scope if it is ambiguous.
2. Identify affected files.
   - List files that will be created or modified before editing.
   - For new commands, expect files under `cmd/skillshare/`, `internal/`, and `tests/integration/`.
3. Write failing tests first.
   - Prefer integration tests using `testutil.Sandbox`.
   - Run the focused test and confirm it fails for the expected reason.
4. Implement the smallest code change that passes the tests.
   - Follow existing package patterns.
   - Use `internal/ui` for terminal output.
   - Add oplog instrumentation for mutating commands.
   - Register new commands in the command map.
5. Refactor with tests green.
   - Run focused tests, then `make check` when the scope warrants it.
   - Apply the 3-strike rule: after three failed repair attempts, stop and report the blocker.
6. Report evidence.
   - List changed files.
   - Tie each acceptance criterion to test evidence.
   - Mention follow-up docs or changelog work when user-visible behavior changed.

## Required Rules

- Test-first for behavior changes.
- Minimal code to satisfy the acceptance criteria.
- Match existing Skillshare style and package boundaries.
- Ask on spec ambiguity instead of guessing.
