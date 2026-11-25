# Snapshot claim audit

Use this when a recovery map, signed-backup receipt or provenance record makes claims about package bytes, file counts or publication, and you must decide which of them hold now.

The record, the receipt and the object store are three different witnesses. Read each one completely, then say which claim came from which.

## The quantities, and how to obtain each

| Quantity | What it counts | How to measure |
| --- | --- | --- |
| Files in a tree | every path in the commit, including symlinks and root files | `git ls-tree -r --name-only <commit> \| wc -l` |
| Distinct blobs | unique object ids among those paths; deduplicates identical content | `git ls-tree -r <commit> \| awk '{print $3}' \| sort -u \| wc -l` |
| Per-Skill file records | `files[]` entries summed across every package in the map | `sum(len(s['files']) for s in d['skills'])` |
| Distinct recorded hashes | unique `sha256` values across those records | set-comprehension over the same records |
| Deployment pairs / registered targets | explicit Manager links vs targets the native receipt registered | count `deployments` per skill; read the receipt field |

These do not have to agree, and agreement between two of them is not evidence about a third. A map that lost one symlink entry and gained one embedded bytecode preimage keeps its total while changing its membership — only a path-set difference shows that.

## Reconcile two snapshots

Compare path sets rather than totals, and classify before explaining:

```python
import subprocess

def tree_paths(repo, commit):
    out = subprocess.run(['git', '-C', repo, 'ls-tree', '-r', commit],
                         capture_output=True, text=True, check=True).stdout
    paths = {}
    for line in out.splitlines():
        meta, path = line.split('\t', 1)
        mode, _, sha = meta.split()
        paths[path] = (mode, sha)
    return paths

a, b = tree_paths(repo, older), tree_paths(repo, newer)
print('removed', sorted(set(a) - set(b)))
print('added', sorted(set(b) - set(a)))
changed = [p for p in set(a) & set(b) if a[p][1] != b[p][1]]
print('content changed', len(changed))
print('mode only', [p for p in changed if a[p][0] != b[p][0]])
```

A net difference in file count equals additions minus removals, not removals alone. When the net change is far smaller than the visible churn, most of the difference is content, not structure — say that instead of attributing the residual to one plausible file.

## Verify the published bytes

```bash
# does the map file itself equal the signed manifest?
shasum -a 256 map.json          # compare with manifest_sha256 in the receipt

# do the published blobs hold the bytes we think are live?
git ls-tree -r <commit> -- <package-dir>
for b in $(git ls-tree -r <commit> -- <package-dir> | awk '{print $3}'); do
  git cat-file -p "$b" | shasum -a 256
done
```

Then confirm the same values in the two live locations the claim is about — the source checkout and the installed library — and compare modes, not just hashes.

Receipts carry `verified_signature`, `remote_manifest_blob`, `matched_tree_entries` and similar. Those are the receipt's assertions about a remote you cannot see. Quote them as the receipt's word; promote them to findings only after an independent measurement agrees.

Reachability is a separate claim from existence:

```bash
git tag --points-at <commit>
git merge-base --is-ancestor <commit> <head> && echo ancestor || echo unreachable
```

A backup clone can carry signed commits as loose objects reachable from no ref: they are real, they verify, and they are not "in" that clone's history. Say which it is.

## A record contradicting itself

Before comparing a record with the world, compare it with the artifact it cites:

1. `grep -n '<manifest-hash>' record.md` and read what the sentence claims that manifest is.
2. Load that manifest and read the value it holds for the file under discussion.
3. `grep -n '<old-hash>' record.md` — if the prose still calls an older value "current", the record contradicts its own citation.

This is the strongest cheap finding available: it needs no production access, no Manager run and no network. Report it as an internal contradiction, and note separately whether the stale value was true of an earlier capture (stale) or never true (wrong).

## Report shape

Keep three buckets distinct and label each claim once:

- **Measured here** — the command and when it ran.
- **The receipt's word** — what another session's record asserts about a remote or an operation you did not perform.
- **Unproved** — what would prove it, including refs your clone lacks and behaviour that needs a live consumer.

Reading a receipt is not observing the operation. "The rebind passed" with a receipt in hand is still the other session's claim until the Manager itself is re-run.

## Portable command notes

- BSD userland on macOS: `head -L`, `readlink -f` and bare `sed -i` are GNU-only. Use `stat -f`, `shasum -a 256`, `sed -i ''` or Python.
- Before rewriting a file another session may be editing, re-read it; a write tool that warns "modified since you last read it" is reporting a real concurrent writer, not a stale cache.
