"""Read a Codex thread's messages, or await its reply to a marked message, through app-server.

Usage:
  read_codex_thread.py THREAD --meta
  read_codex_thread.py THREAD --marker TEXT [--pages N] [--wait SECONDS] [--interval SECONDS]

The script starts a short-lived `codex app-server` over stdio JSON-RPC. With --meta it
prints the thread's name and preview. With --marker it pages `thread/items/list` newest
first until the latest user message that contains TEXT, then prints the user and agent
messages from there on; tool calls, their output and reasoning are never printed. With
--wait it polls until an agent message follows the marked one or the deadline passes.

Exit codes: 0 reply found or plain read, 2 deadline passed without a reply, 3 marked
message not delivered yet, 4 app-server failure.
"""

from __future__ import annotations

import argparse
import datetime
import json
import subprocess
import sys
import threading
import time


class AppServerError(RuntimeError):
    """The app-server closed, timed out or answered with an error."""


class AppServer:
    """One short-lived `codex app-server` session over stdio."""

    def __init__(self, deadline_seconds: float = 120) -> None:
        self.process = subprocess.Popen(
            ["codex", "app-server"],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
        )
        assert self.process.stdin is not None and self.process.stdout is not None
        self.stdin, self.stdout = self.process.stdin, self.process.stdout
        self.timer = threading.Timer(deadline_seconds, self.process.kill)
        self.timer.start()
        self.next_id = 1
        self.call("initialize", {"clientInfo": {"name": "codex-thread-messaging", "version": "1"}})
        self.send({"method": "initialized"})

    def send(self, message: dict) -> None:
        self.stdin.write(json.dumps(message) + "\n")
        self.stdin.flush()

    def call(self, method: str, params: dict) -> dict:
        request_id, self.next_id = self.next_id, self.next_id + 1
        self.send({"id": request_id, "method": method, "params": params})
        for line in self.stdout:
            reply = json.loads(line)
            if reply.get("id") == request_id:
                if "error" in reply:
                    raise AppServerError(json.dumps(reply["error"])[:800])
                return reply.get("result") or {}
        raise AppServerError("app-server closed before responding; run from a terminal that can write ~/.codex")

    def close(self) -> None:
        self.timer.cancel()
        self.process.kill()
        self.process.wait()


def message(entry: dict) -> tuple[str, str, str, str] | None:
    """Return (role, phase, text, time) for a user or agent message item, else None."""
    item = entry.get("item") or {}
    stamp = entry.get("startedAtMs")
    when = datetime.datetime.fromtimestamp(stamp / 1000).strftime("%H:%M:%S") if stamp else "?"
    if item.get("type") == "userMessage":
        text = "".join(str(part.get("text", "")) for part in item.get("content") or [])
        return "user", "", text, when
    if item.get("type") == "agentMessage":
        return "agent", item.get("phase") or "", str(item.get("text", "")), when
    return None


def since_marker(thread: str, marker: str, pages: int) -> list[tuple[str, str, str, str]] | None:
    """Page newest first until the marked user message; None when it is not delivered."""
    server = AppServer()
    try:
        newer: list[tuple[str, str, str, str]] = []
        cursor = None
        for _ in range(pages):
            params = {"threadId": thread, "limit": 200, "sortDirection": "desc"}
            if cursor:
                params["cursor"] = cursor
            result = server.call("thread/items/list", params)
            for entry in result.get("data") or []:
                found = message(entry)
                if found is None:
                    continue
                newer.append(found)
                if found[0] == "user" and marker in found[2]:
                    return list(reversed(newer))
            cursor = result.get("nextCursor")
            if not cursor:
                break
        return None
    finally:
        server.close()


def meta(thread: str) -> dict:
    """Return the thread's name, preview, working directory and source."""
    server = AppServer()
    try:
        result = server.call("thread/read", {"threadId": thread, "includeTurns": False})
    finally:
        server.close()
    data = result.get("thread") or result
    return {key: data.get(key) for key in ("id", "name", "preview", "cwd", "source")}


def main() -> int:
    parser = argparse.ArgumentParser(description="Read a Codex thread through app-server.")
    parser.add_argument("thread")
    parser.add_argument("--meta", action="store_true")
    parser.add_argument("--marker", default="")
    parser.add_argument("--pages", type=int, default=30)
    parser.add_argument("--wait", type=float, default=0)
    parser.add_argument("--interval", type=float, default=60)
    options = parser.parse_args()
    try:
        if options.meta:
            print(json.dumps(meta(options.thread), ensure_ascii=False))
            return 0
        if not options.marker:
            parser.error("--marker is required unless --meta is given")
        deadline = time.monotonic() + options.wait
        while True:
            selected = since_marker(options.thread, options.marker, options.pages)
            replied = bool(selected) and any(role == "agent" for role, *_ in selected[1:])
            if not options.wait or replied or time.monotonic() >= deadline:
                break
            time.sleep(min(options.interval, max(0, deadline - time.monotonic())))
    except AppServerError as error:
        print(f"app-server failure: {error}", file=sys.stderr)
        return 4
    if selected is None:
        print(f"no delivered user message contains {options.marker!r} in {options.pages} pages")
        return 3
    for role, phase, text, when in selected:
        print(f"--- {role} {phase} {when} ({len(text)} chars)\n{text[:3000]}")
    return 0 if replied or not options.wait else 2


if __name__ == "__main__":
    sys.exit(main())
