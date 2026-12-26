---
name: technical-writing-architect
description: Use when writing or restructuring technical documentation, architecture notes, runbooks, API docs, README files, developer guides, or operational docs that must be accurate, maintainable, and executable.
---

# Technical Writing Architect

## Overview

Technical documentation is an operational interface. Optimize it for the reader's task, the authoritative source of truth, and the evidence needed to keep it current.

## When To Use

- Use for technical docs, architecture docs, runbooks, API references, setup guides, README files, migration notes, and developer handbooks.
- Use when docs may be stale, duplicated, ambiguous, hard to verify, or unclear about ownership.
- Do not use for research synthesis, meeting notes, or broad strategy memos unless the output is primarily technical documentation.

## Workflow

1. Define the document contract: audience, task, prerequisite knowledge, authority, owner, and expected update trigger.
2. Map claims to evidence: commands, paths, configs, API behavior, screenshots, tests, logs, or source links.
3. Choose the smallest useful structure: purpose, prerequisites, procedure, verification, troubleshooting, and maintenance notes.
4. Write in task order. Keep conceptual explanation near the step where it changes user behavior.
5. Verify commands, paths, options, examples, and links. Mark uncertainty explicitly instead of smoothing it over.
6. Remove duplicate truth or point to the canonical home.

## Completion Gate

- Reader can tell whether the doc applies to their case.
- Every risky claim has a verification path or source.
- Commands and examples are current enough for the stated environment.
- Ownership, freshness, and known gaps are visible.
