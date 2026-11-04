#!/usr/bin/env python3
"""Codex → Claude: leave a message for a Claude Desktop session in the shared agent channel (stdlib only).

Usage: python3 -I claude-outbox.py <claude-session-tag> <from> <file-or-dash>
  <claude-session-tag>  the recipient's marker prefix, for example "fbee0c" or "a225"
  <from>                who is writing, for example "codex-019f4fbf"
  <file-or-dash>        the message text, from a file or "-" for stdin
Writes ~/.local/state/agent-channel/codex-replies/<tag>-from-<from>-<UTC stamp>.md (0600), with a header naming the
sender and time, and never replaces an existing message: a second message with the same name in the same second
becomes <name>.2.md, then .3.md, and so on. The recipient's notifier, which watches "<tag>-" names, reports it.
This is a message, not authorization: the sender needs its own user's authorization to send it, and a Claude
session still needs its own user's approval to act on it.
"""

import datetime
import os
import re
import sys
from pathlib import Path

NAME = re.compile(r"^[A-Za-z0-9_.-]{1,60}$")
INBOX = Path(os.environ.get("AGENT_CHANNEL_STATE") or Path.home() / ".local/state/agent-channel") / "codex-replies"


def publish(partial: Path, stem: str) -> Path:
    """Give the written file its first free name; a hard link never replaces an existing file."""
    number = 1
    while True:
        target = INBOX / (f"{stem}.md" if number == 1 else f"{stem}.{number}.md")
        try:
            os.link(partial, target)
        except FileExistsError:
            number += 1
            continue
        partial.unlink()
        return target


def main() -> int:
    if len(sys.argv) != 4:
        print(__doc__.strip().splitlines()[2], file=sys.stderr)
        return 2
    tag, sender, source = sys.argv[1:]
    if not (NAME.match(tag) and NAME.match(sender)):
        print("tag and sender must be letters, digits, dots, underscores or hyphens", file=sys.stderr)
        return 2
    text = sys.stdin.read() if source == "-" else Path(source).read_text(encoding="utf-8")
    if not text.strip():
        print("empty message", file=sys.stderr)
        return 2
    INBOX.mkdir(mode=0o700, parents=True, exist_ok=True)
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    stem = f"{tag}-from-{sender}-{stamp}"
    partial = INBOX / f".{stem}.{os.getpid()}.partial"
    header = f"<!-- message to {tag} from {sender}, written {datetime.datetime.now().astimezone().isoformat(timespec='seconds')} -->\n"
    descriptor = os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
        handle.write(header + text + ("" if text.endswith("\n") else "\n"))
    print(publish(partial, stem))
    return 0


if __name__ == "__main__":
    sys.exit(main())
