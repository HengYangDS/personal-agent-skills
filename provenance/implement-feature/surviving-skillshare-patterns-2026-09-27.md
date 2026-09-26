# Skillshare Feature Patterns

Use these conventions when implementing Skillshare Go features.

## Typical Files

```text
cmd/skillshare/<command>.go          # command handler
cmd/skillshare/<command>_project.go  # project-mode handler when dual-mode
internal/<package>/<feature>.go      # core logic
tests/integration/<command>_test.go  # integration test
```

## Integration Test Shape

```go
func TestFeature_BasicCase(t *testing.T) {
    sb := testutil.NewSandbox(t)
    defer sb.Cleanup()

    sb.CreateSkill("test-skill", map[string]string{
        "SKILL.md": "---\nname: test-skill\n---\n# Content",
    })

    result := sb.RunCLI("command", "args...")

    result.AssertSuccess()
    result.AssertOutputContains("expected output")
}
```

Run focused tests first:

```bash
go test ./tests/integration -run TestFeature_BasicCase
```

Then run broader checks when the feature is ready:

```bash
make test-int
make check
```

## Handler Split Convention

Large commands are split by concern. The dispatch file should only parse flags and route modes.

| Suffix | Purpose | Example |
|---|---|---|
| `<cmd>.go` | Flag parsing and mode routing | `install.go` |
| `_handlers.go` | Core handler logic | `install_handlers.go` |
| `_render.go` / `_audit_render.go` | Output rendering | `audit_render.go` |
| `_prompt.go` / `_prompt_tui.go` | Prompt logic | `install_prompt.go` |
| `_tui.go` | Full-screen TUI | `list_tui.go` |
| `_batch.go` | Batch orchestration | `update_batch.go` |
| `_resolve.go` | Target or skill resolution | `update_resolve.go` |
| `_context.go` | Mode-specific context | `install_context.go` |
| `_format.go` | Output formatting helpers | `log_format.go` |

## Dual-Mode Commands

Most commands support global (`-g`) and project (`-p`) modes:

```go
func handleMyCommand(args []string) error {
    mode, rest, err := parseModeArgs(args)
    if err != nil {
        return err
    }

    switch mode {
    case modeProject:
        return handleMyCommandProject(rest)
    default:
        return handleMyCommandGlobal(rest)
    }
}
```

Create `<cmd>_project.go` for project-mode behavior and use `parseModeArgs()` from `mode.go`.

## TUI And Output

Interactive prompts use Bubble Tea, not survey.

- `checklist_tui.go`: shared checklist or radio picker.
- `list_tui.go`: filterable list with detail panel.
- `search_tui.go`: multi-select checkbox list.
- Palette: cyan `Color("6")`, gray `Color("8")`, yellow `#D4D93C`.
- Dispatch order: JSON output, TUI when TTY and allowed, empty check, plain text.

## Web API Endpoints

If the feature needs a Web UI endpoint, add `internal/server/handler_<name>.go`:

```go
func (s *Server) handleName(w http.ResponseWriter, r *http.Request) {
    writeJSON(w, result)
    // writeError(w, 400, msg)
}
```

Register the route in `server.go` and branch on `s.IsProjectMode()` for mode-specific behavior.

## Oplog Instrumentation

Mutating commands log to `operations.log` as JSONL:

```go
start := time.Now()
// ... do work ...
e := oplog.NewEntry("command-name", statusFromErr(err), time.Since(start))
e.Args = map[string]any{"key": value}
oplog.Write(configPath, oplog.OpsFile, e)
```

Security scans write to `oplog.AuditFile`.

## E2E Runbooks

Create `ai_docs/tests/<slug>_runbook.md` for major features:

- New command or subcommand.
- Install, uninstall, or sync flow changes.
- Security behavior such as audit, hash verification, or rollback.
- Multi-step user workflow.
- Edge cases not covered by integration tests alone, such as Docker, network, or permissions.

Runbook conventions:

- Pure Markdown, no YAML.
- Each step has a `bash` block and an `Expected` block.
- `ss` means `skillshare`.
- `~` means ssenv-isolated home.
- The runbook should be executable by the `cli-e2e-test` skill.
