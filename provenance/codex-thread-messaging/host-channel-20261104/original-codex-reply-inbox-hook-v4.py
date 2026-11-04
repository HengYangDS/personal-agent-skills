#!/usr/bin/env python3
"""Codex Stop hook: deliver correlated replies to Claude sessions through a shared inbox (stdlib only).

Codex runs this at the end of every turn with one JSON object on stdin (documented fields: session_id, turn_id,
last_assistant_message). When the last assistant message starts with "[re:<marker>]", the hook writes
<inbox>/<marker>.md atomically, with a header naming the thread, turn and time. Any other turn writes nothing.
It always prints "{}" and exits 0, so it never blocks, continues or alters a Codex turn.
Inbox: $CODEX_REPLY_INBOX, or ~/.local/state/agent-channel/codex-replies (mode 0700, files 0600).
"""

import datetime
import json
import os
import re
import sys
from pathlib import Path

MARKER = re.compile(r"\[re:([A-Za-z0-9_.-]{1,120})\]")
INBOX = Path(os.environ.get("CODEX_REPLY_INBOX") or Path.home() / ".local/state/agent-channel/codex-replies")


def deliver(event: dict) -> None:
    text = event.get("last_assistant_message")
    if not isinstance(text, str):
        return
    found = MARKER.match(text.lstrip())
    if not found:
        return
    marker = found.group(1)
    thread = str(event.get("session_id") or "unknown")
    INBOX.mkdir(mode=0o700, parents=True, exist_ok=True)
    now = datetime.datetime.now().astimezone().isoformat(timespec="seconds")
    header = (f"<!-- codex reply: thread {thread}, turn {event.get('turn_id')}, "
              f"marker {marker}, delivered {now} by the Codex Stop hook -->\n")
    # Keep every delivered reply: the first reply to a marker takes <marker>.md, another thread's reply takes
    # <marker>@<thread8>.md, and any later reply takes the next free numbered name, as in <marker>.2.md.
    stem = marker
    first = INBOX / f"{marker}.md"
    if first.exists() and f"thread {thread}," not in first.read_text(encoding="utf-8", errors="replace").split("\n", 1)[0]:
        stem = f"{marker}@{thread[:8]}"
    partial = INBOX / f".{marker}.{os.getpid()}.partial"
    created = False
    try:
        descriptor = os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        created = True
        with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
            handle.write(header + text + ("" if text.endswith("\n") else "\n"))
        # A hard link never replaces an existing file, so two deliveries can never overwrite each other.
        number = 1
        while True:
            target = INBOX / (f"{stem}.md" if number == 1 else f"{stem}.{number}.md")
            try:
                os.link(partial, target)
                break
            except FileExistsError:
                number += 1
    finally:
        if created:
            partial.unlink()


def main() -> int:
    try:
        event = json.loads(sys.stdin.read() or "{}")
        if isinstance(event, dict) and event.get("hook_event_name", "Stop") == "Stop":
            deliver(event)
    except Exception as error:  # a hook must never fail the turn; leave one line for the operator
        print(f"codex-reply-inbox-hook: {type(error).__name__}: {error}", file=sys.stderr)
    print("{}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
