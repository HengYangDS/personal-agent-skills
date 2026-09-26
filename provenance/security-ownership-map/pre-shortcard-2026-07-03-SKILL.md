---
name: security-ownership-map
description: Use when the user explicitly asks for security-oriented git ownership, bus-factor, CODEOWNERS drift, orphaned sensitive code, hidden sensitive-code owners, or security maintainer topology analysis. Do not use for general maintainer lists or non-security ownership questions.
---

# Security Ownership Map

Build a git-history-backed people-to-file ownership map for security risk analysis.

## Workflow

1. Confirm the repo, time window, and security question.
2. Decide sensitivity rules: defaults or a `pattern,tag,weight` CSV.
3. Run `scripts/run_ownership_map.py` from this skill against the target repo.
4. Query bounded JSON slices with `scripts/query_ownership.py`; avoid loading full graph outputs into context.
5. Use `references/usage.md` for common commands and `references/neo4j-import.md` for graph persistence.

## Default Build

```bash
python /path/to/security-ownership-map/scripts/run_ownership_map.py \
  --repo . \
  --out ownership-map-out \
  --since "12 months ago" \
  --emit-commits
```

Defaults: author identity, author date, merge commits excluded, Dependabot excluded, co-change graph enabled, noisy glue files excluded, communities computed.

## Common Queries

```bash
python /path/to/security-ownership-map/scripts/query_ownership.py --data-dir ownership-map-out summary --section orphaned_sensitive_code
python /path/to/security-ownership-map/scripts/query_ownership.py --data-dir ownership-map-out summary --section hidden_owners
python /path/to/security-ownership-map/scripts/query_ownership.py --data-dir ownership-map-out files --tag auth --bus-factor-max 1
python /path/to/security-ownership-map/scripts/query_ownership.py --data-dir ownership-map-out people --sort sensitive_touches --limit 10
```

## Output

Key files: `people.csv`, `files.csv`, `edges.csv`, `cochange_edges.csv`, `summary.json`, `communities.json`, and graph JSON/GraphML outputs.

## Guardrails

- Keep outputs outside committed source unless the user asks for committed artifacts.
- State whether attribution used author or committer identity.
- Compare `summary.json` against CODEOWNERS before claiming ownership drift.
- Narrow huge repos with `--since`, `--until`, and co-change filters.
