---
name: screenshot
description: Use when the user explicitly asks for a desktop/system screenshot, app/window capture, full-screen capture, or pixel region, or when browser/app-specific capture tools are unavailable.
---

# Screenshot Capture

Prefer browser, Figma, Playwright, or other tool-specific screenshot APIs when they fit. Use this skill for OS-level desktop capture.

## Save Location

1. User-specified path wins.
2. User-requested screenshot without a path uses the OS default location.
3. Codex inspection screenshots go to temp.

## Commands

Run macOS permission preflight before app/window capture:

```bash
bash ~/.codex/skills/screenshot/scripts/ensure_macos_permissions.sh
```

Capture examples:

```bash
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --mode temp
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --path output/screen.png
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --app "Codex" --mode temp
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --region 100,200,800,600 --mode temp
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --active-window --mode temp
python3 ~/.codex/skills/screenshot/scripts/take_screenshot.py --list-windows --app "Codex"
```

The helper prints one path per capture; inspect each returned path with the image viewer when needed.

## Notes

- macOS app/window capture may require Screen Recording permission.
- Linux uses `scrot`, `gnome-screenshot`, or ImageMagick `import`.
- Windows still uses the bundled PowerShell helper:

```powershell
powershell -ExecutionPolicy Bypass -File <path-to-skill>/scripts/take_screenshot.ps1
```

```bash
screencapture -x -i output/interactive.png
```

### Linux

- Full screen:

```bash
scrot output/screen.png
```

```bash
gnome-screenshot -f output/screen.png
```

```bash
import -window root output/screen.png
```

- Pixel region:

```bash
scrot -a 100,200,800,600 output/region.png
```

```bash
import -window root -crop 800x600+100+200 output/region.png
```

- Active window:

```bash
scrot -u output/window.png
```

```bash
gnome-screenshot -w -f output/window.png
```

## Error handling

- On macOS, run `bash <path-to-skill>/scripts/ensure_macos_permissions.sh` first to request Screen Recording in one place.
- If you see "screen capture checks are blocked in the sandbox", "could not create image from display", or Swift `ModuleCache` permission errors in a sandboxed run, rerun the command with escalated permissions.
- If macOS app/window capture returns no matches, run `--list-windows --app "AppName"` and retry with `--window-id`, and make sure the app is visible on screen.
- If Linux region/window capture fails, check tool availability with `command -v scrot`, `command -v gnome-screenshot`, and `command -v import`.
- If saving to the OS default location fails with permission errors in a sandbox, rerun the command with escalated permissions.
- Always report the saved file path in the response.
