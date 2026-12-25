"""Focused public-fixture tests; no user thread, credentials or model calls."""

from __future__ import annotations

import contextlib
import datetime
import importlib.util
import io
import json
import os
from pathlib import Path
import select
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch


SCRIPT = (
    Path(__file__).resolve().parents[1]
    / "skills/hengyangds--codex-thread-messaging/scripts/read_codex_thread.py"
)
SPEC = importlib.util.spec_from_file_location("thread_reader", SCRIPT)
READER = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = READER
SPEC.loader.exec_module(READER)
THREAD = "00000000-0000-4000-8000-000000000001"
MARKER = "public-fixture-1"
ORIGINAL_POPEN = subprocess.Popen

OUTBOX_SCRIPT = SCRIPT.parent / "agent-channel/claude-outbox.py"
OUTBOX_SPEC = importlib.util.spec_from_file_location("channel_outbox", OUTBOX_SCRIPT)
OUTBOX = importlib.util.module_from_spec(OUTBOX_SPEC)
OUTBOX_SPEC.loader.exec_module(OUTBOX)

HOOK_SCRIPT = SCRIPT.parent / "agent-channel/codex-reply-inbox-hook.py"
HOOK_SPEC = importlib.util.spec_from_file_location("channel_hook", HOOK_SCRIPT)
HOOK = importlib.util.module_from_spec(HOOK_SPEC)
HOOK_SPEC.loader.exec_module(HOOK)


class HookTests(unittest.TestCase):
    def setUp(self) -> None:
        parent = SCRIPT.parents[3] / "build/runtime/work"
        parent.mkdir(parents=True, exist_ok=True)
        fixture = tempfile.TemporaryDirectory(prefix="channel-hook-test-", dir=parent)
        self.addCleanup(fixture.cleanup)
        self.inbox = Path(fixture.name) / "codex-replies"

    def event(self, text: str, *, thread: str = THREAD) -> dict:
        return {
            "hook_event_name": "Stop",
            "session_id": thread,
            "turn_id": "public-turn",
            "last_assistant_message": f"[re:{MARKER}] {text}\n",
        }

    def test_concurrent_native_publishers_preserve_every_complete_reply(self) -> None:
        self.inbox.mkdir()
        child = "\n".join([
            "import importlib.util, json, os, sys",
            "spec = importlib.util.spec_from_file_location('hook', sys.argv[1])",
            "hook = importlib.util.module_from_spec(spec); spec.loader.exec_module(hook)",
            "hook.INBOX = __import__('pathlib').Path(sys.argv[2])",
            "def gate(call):",
            "    entered = False",
            "    def held(*args, **kwargs):",
            "        nonlocal entered",
            "        if not entered:",
            "            entered = True; print('ready', flush=True); sys.stdin.readline()",
            "        return call(*args, **kwargs)",
            "    return held",
            "hook.os.replace = gate(hook.os.replace); hook.os.link = gate(hook.os.link)",
            "hook.deliver(json.loads(sys.argv[3]))",
        ])
        bodies = [f"reply {i} 完整内容" for i in range(6)]
        processes = []
        try:
            for text in bodies:
                processes.append(subprocess.Popen(
                    [
                        sys.executable, "-I", "-B", "-c", child,
                        str(HOOK_SCRIPT), str(self.inbox), json.dumps(self.event(text)),
                    ],
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                ))
            for process in processes:
                self.assertTrue(
                    select.select([process.stdout], [], [], 5)[0],
                    "publisher did not reach its publication boundary",
                )
                self.assertEqual(process.stdout.readline(), b"ready\n")
            for process in processes:
                process.stdin.write(b"\n")
                process.stdin.flush()
            for process in processes:
                output, errors = process.communicate(timeout=5)
                self.assertEqual((process.returncode, output, errors), (0, b"", b""))
            files = sorted(self.inbox.glob("*.md"))
            self.assertEqual(
                len(files), len(bodies), "successful concurrent hook deliveries lost a reply"
            )
            self.assertCountEqual(
                [p.read_text().split("\n", 1)[1] for p in files],
                [self.event(t)["last_assistant_message"] for t in bodies],
            )
            self.assertEqual([p.stat().st_mode & 0o777 for p in files], [0o600] * len(bodies))
            self.assertEqual([p.stat().st_nlink for p in files], [1] * len(bodies))
            self.assertEqual(list(self.inbox.glob("*.partial")), [])
        finally:
            for process in processes:
                if process.poll() is None:
                    process.kill()
                process.wait(timeout=3)
                for handle in (process.stdin, process.stdout, process.stderr):
                    if handle is not None and not handle.closed:
                        handle.close()

    def test_existing_cross_thread_reply_and_foreign_partial_are_preserved(self) -> None:
        other = "00000002-0000-4000-8000-000000000002"
        with patch.object(HOOK, "INBOX", self.inbox):
            HOOK.deliver(self.event("first"))
            foreign = self.inbox / ".foreign.partial"
            foreign.write_text("preserve foreign bytes\n")
            HOOK.deliver(self.event("second", thread=other))
            HOOK.deliver(self.event("third", thread=other))
        self.assertEqual(foreign.read_text(), "preserve foreign bytes\n")
        self.assertEqual(
            sorted(p.name for p in self.inbox.glob("*.md")),
            [f"{MARKER}.md", f"{MARKER}@00000002.2.md", f"{MARKER}@00000002.md"],
        )
        self.assertTrue(
            (self.inbox / f"{MARKER}.md").read_text().endswith(
                self.event("first")["last_assistant_message"]
            )
        )

    def test_failed_publication_removes_only_the_owned_partial_and_keeps_hook_success(self) -> None:
        self.inbox.mkdir()
        foreign = self.inbox / ".foreign.partial"
        foreign.write_text("preserve foreign bytes\n")
        output, errors = io.StringIO(), io.StringIO()
        failure = PermissionError(13, "denied")
        with (
            patch.object(HOOK, "INBOX", self.inbox),
            patch.object(HOOK.sys, "stdin", io.StringIO(json.dumps(self.event("complete")))),
            patch.object(HOOK.os, "replace", side_effect=failure),
            patch.object(HOOK.os, "link", side_effect=failure),
            contextlib.redirect_stdout(output), contextlib.redirect_stderr(errors),
        ):
            code = HOOK.main()
        self.assertEqual((code, output.getvalue()), (0, "{}\n"))
        self.assertIn("PermissionError", errors.getvalue())
        self.assertEqual(list(self.inbox.iterdir()), [foreign])
        self.assertEqual(foreign.read_text(), "preserve foreign bytes\n")

    def test_invalid_thread_is_refused_without_creating_an_inbox(self) -> None:
        with patch.object(HOOK, "INBOX", self.inbox):
            HOOK.deliver(self.event("not publishable", thread="../outside"))
        self.assertFalse(self.inbox.exists())

    def test_invalid_thread_cannot_publish_outside_the_admitted_inbox(self) -> None:
        with patch.object(HOOK, "INBOX", self.inbox):
            HOOK.deliver(self.event("existing complete reply"))
            (self.inbox / f"{MARKER}@").mkdir()
            existing = (self.inbox / f"{MARKER}.md").read_bytes()
            HOOK.deliver(self.event("must not escape", thread="/../../"))
        self.assertFalse((self.inbox.parent / ".md").exists())
        self.assertEqual((self.inbox / f"{MARKER}.md").read_bytes(), existing)

    def test_original_hook_entry_returns_empty_decision_for_nonreply_and_bad_json(self) -> None:
        for payload in (
            "invalid-json", "[]", json.dumps({"hook_event_name": "PreToolUse"}),
            json.dumps({"hook_event_name": "Stop", "last_assistant_message": "ordinary answer"}),
        ):
            with self.subTest(payload=payload):
                result = subprocess.run(
                    [sys.executable, "-I", "-B", str(HOOK_SCRIPT)], input=payload,
                    text=True, capture_output=True, timeout=5,
                    env={**os.environ, "CODEX_REPLY_INBOX": str(self.inbox)},
                )
                self.assertEqual((result.returncode, result.stdout), (0, "{}\n"))
                self.assertFalse(self.inbox.exists())

    def test_original_hook_entry_publishes_complete_stop_notification_without_decision(self) -> None:
        event = self.event("complete notification 完整消息\n" * 200)
        result = subprocess.run(
            [sys.executable, "-I", "-B", str(HOOK_SCRIPT)], input=json.dumps(event),
            text=True, capture_output=True, timeout=5,
            env={**os.environ, "CODEX_REPLY_INBOX": str(self.inbox)},
        )
        self.assertEqual((result.returncode, result.stdout, result.stderr), (0, "{}\n", ""))
        files = list(self.inbox.iterdir())
        self.assertEqual([p.name for p in files], [f"{MARKER}.md"])
        self.assertEqual(files[0].read_text().split("\n", 1)[1], event["last_assistant_message"])
        self.assertEqual(files[0].stat().st_mode & 0o777, 0o600)


class FrozenDateTime(datetime.datetime):
    @classmethod
    def now(cls, tz=None):
        return cls(2026, 11, 4, 10, 30, 0, tzinfo=tz)


class OutboxTests(unittest.TestCase):
    def setUp(self) -> None:
        parent = SCRIPT.parents[3] / "build/runtime/work"
        parent.mkdir(parents=True, exist_ok=True)
        fixture = tempfile.TemporaryDirectory(prefix="channel-outbox-test-", dir=parent)
        self.addCleanup(fixture.cleanup)
        self.inbox = Path(fixture.name) / "codex-replies"

    def send(self, text: str, *, tag: str = "fixture", source: str = "-") -> tuple[int, str, str]:
        output, errors = io.StringIO(), io.StringIO()
        with (
            patch.object(OUTBOX, "INBOX", self.inbox),
            patch.object(OUTBOX.datetime, "datetime", FrozenDateTime),
            patch.object(OUTBOX.sys, "argv", [str(OUTBOX_SCRIPT), tag, "root", source]),
            patch.object(OUTBOX.sys, "stdin", io.StringIO(text)),
            contextlib.redirect_stdout(output),
            contextlib.redirect_stderr(errors),
        ):
            code = OUTBOX.main()
        return code, output.getvalue(), errors.getvalue()

    def test_two_same_second_messages_preserve_full_content(self) -> None:
        first = "first complete message 第一条\n"
        second = "second complete message 第二条\n"
        a = self.send(first)
        b = self.send(second)
        self.assertEqual((a[0], a[2], b[0], b[2]), (0, "", 0, ""))
        self.assertNotEqual(a[1], b[1], "two successful sends must not share a destination")
        files = sorted(self.inbox.glob("*.md"))
        self.assertEqual(len(files), 2)
        bodies = [p.read_text().split("\n", 1)[1] for p in files]
        self.assertCountEqual(bodies, [first, second])
        self.assertEqual([p.stat().st_mode & 0o777 for p in files], [0o600, 0o600])
        self.assertEqual(list(self.inbox.glob("*.partial")), [])

    def test_existing_destination_is_preserved_and_next_name_is_used(self) -> None:
        self.inbox.mkdir(parents=True)
        destination = self.inbox / "fixture-from-root-20261104T103000Z.md"
        destination.write_text("foreign complete message\n")
        result = self.send("new complete message\n")
        self.assertEqual((result[0], result[2]), (0, ""))
        self.assertEqual(destination.read_text(), "foreign complete message\n")
        published = Path(result[1].strip())
        self.assertEqual(published.name, "fixture-from-root-20261104T103000Z.2.md")
        self.assertTrue(published.read_text().endswith("new complete message\n"))
        self.assertEqual(published.stat().st_mode & 0o777, 0o600)
        self.assertEqual(published.stat().st_nlink, 1)
        self.assertCountEqual(list(self.inbox.iterdir()), [destination, published])

    def test_publication_error_returns_failure_and_removes_only_owned_partial(self) -> None:
        self.inbox.mkdir(parents=True)
        foreign = self.inbox / ".foreign.partial"
        foreign.write_text("preserve foreign bytes\n")
        with patch.object(OUTBOX.os, "link", side_effect=PermissionError(13, "denied")):
            code, output, errors = self.send("complete message\n")
        self.assertEqual((code, output), (1, ""))
        self.assertIn("message not delivered", errors)
        self.assertEqual(foreign.read_text(), "preserve foreign bytes\n")
        self.assertEqual(list(self.inbox.iterdir()), [foreign])

    def test_original_cli_complete_unicode_message_and_bounded_cleanup(self) -> None:
        text = "complete CLI message 完整消息\n" * 100
        result = subprocess.run(
            [sys.executable, "-I", "-B", str(OUTBOX_SCRIPT), "fixture", "root", "-"],
            input=text,
            text=True,
            capture_output=True,
            timeout=5,
            env={**os.environ, "AGENT_CHANNEL_STATE": str(self.inbox.parent)},
        )
        self.assertEqual((result.returncode, result.stderr), (0, ""))
        destination = Path(result.stdout.strip())
        self.assertEqual(destination.parent, self.inbox)
        self.assertEqual(destination.read_text().split("\n", 1)[1], text)
        self.assertEqual(destination.stat().st_mode & 0o777, 0o600)
        self.assertEqual(list(self.inbox.iterdir()), [destination])

    def test_input_and_directory_io_failures_report_without_publication(self) -> None:
        code, output, errors = self.send("", source=str(self.inbox.parent / "absent.txt"))
        self.assertEqual((code, output), (1, ""))
        self.assertIn("cannot read message", errors)
        self.assertFalse(self.inbox.exists())
        with patch.object(OUTBOX.Path, "mkdir", side_effect=PermissionError(13, "denied")):
            code, output, errors = self.send("complete message\n")
        self.assertEqual((code, output), (1, ""))
        self.assertIn("message not delivered", errors)
        self.assertFalse(self.inbox.exists())

    def test_invalid_recipient_name_is_refused_before_inbox_creation(self) -> None:
        code, output, errors = self.send("must not be sent\n", tag="fixture\n")
        self.assertEqual((code, output), (2, ""))
        self.assertIn("tag and sender", errors)
        self.assertFalse(self.inbox.exists())


def entry(role: str, text: str, phase: str | None = None, turn: str = "turn-1") -> dict:
    item = {"id": "fixture", "type": role + "Message"}
    if role == "user":
        item["content"] = [{"type": "text", "text": text}]
    else:
        item.update({"text": text, "phase": phase})
    return {"item": item, "turnId": turn}


ASK = entry("user", f"[msg:{MARKER}] public question")
COMMENTARY = entry("agent", f"[re:{MARKER}] still working", "commentary")
FINAL = entry("agent", f"[re:{MARKER}] finished", "final_answer")


class Pages:
    def __init__(self, pages: list[dict]) -> None:
        self.pages = iter(pages)
        self.calls: list[tuple[str, dict]] = []

    def call(self, method: str, params: dict) -> dict:
        self.calls.append((method, params))
        return next(self.pages)


class ReaderTests(unittest.TestCase):
    def setUp(self) -> None:
        self.children: list[subprocess.Popen] = []

    def tearDown(self) -> None:
        for child in self.children:
            self.assertIsNotNone(child.poll(), "owned fixture child remains running")

    def run_transport(
        self, results: list[dict], args: list[str], *, mode: str = "normal"
    ) -> tuple[int, str, str, float]:
        fixture = "\n".join(
            [
                "import json, sys, time",
                f"results = iter({results!r})",
                "for line in sys.stdin:",
                "    request = json.loads(line)",
                "    if 'id' not in request: continue",
                "    if request['method'] == 'initialize':",
                f"        mode = {mode!r}",
                "        if mode == 'init-close': sys.exit(0)",
                "        if mode == 'init-hang': time.sleep(10)",
                "        if mode == 'bad-json': print('invalid-json', flush=True); continue",
                "        response = {}",
                "    else:",
                f"        if {mode!r} == 'read-hang': time.sleep(10)",
                "        response = next(results)",
                "    print(json.dumps({'id': request['id'], 'result': response}), flush=True)",
            ]
        )

        def spawn(argv: list[str], **kwargs: object) -> subprocess.Popen:
            self.assertEqual(argv, ["codex", "app-server"])
            child = ORIGINAL_POPEN([sys.executable, "-I", "-c", fixture], **kwargs)
            self.children.append(child)
            return child

        output, errors = io.StringIO(), io.StringIO()
        started = time.monotonic()
        with patch.object(READER.subprocess, "Popen", spawn):
            with contextlib.redirect_stdout(output), contextlib.redirect_stderr(errors):
                code = READER.main([THREAD, *args])
        return code, output.getvalue(), errors.getvalue(), time.monotonic() - started

    def test_complete_long_unicode_final_without_tool_or_commentary_output(self) -> None:
        text = f"[re:{MARKER}] " + "complete unicode 回复\n" * 6000
        final = entry("agent", text, "final_answer")
        tool = {"turnId": "turn-1", "item": {"type": "commandExecution", "output": "never print"}}
        result = {"data": [final, tool, COMMENTARY, ASK], "nextCursor": None}
        code, output, errors, _ = self.run_transport([result], ["--marker", MARKER])
        self.assertEqual((code, output, errors), (0, text + "\n", ""))
        self.assertEqual(len(self.children), 1)

    def test_delivered_commentary_is_pending_even_without_wait(self) -> None:
        code, output, errors, _ = self.run_transport(
            [{"data": [COMMENTARY, ASK]}], ["--marker", MARKER]
        )
        self.assertEqual(code, 2)
        self.assertEqual(output, "")
        self.assertIn("no matching final_answer", errors)

    def test_missing_marker_is_window_qualified_not_success(self) -> None:
        code, output, errors, _ = self.run_transport(
            [{"data": [FINAL]}], ["--marker", MARKER, "--pages", "1"]
        )
        self.assertEqual((code, output), (3, ""))
        self.assertIn("inspected 1-page window", errors)

    def test_wait_reuses_one_connection_and_stops_at_correlated_final(self) -> None:
        code, output, errors, _ = self.run_transport(
            [{"data": [COMMENTARY, ASK]}, {"data": [FINAL, ASK]}],
            ["--marker", MARKER, "--wait", "1", "--interval", "0.01"],
        )
        self.assertEqual((code, output, errors), (0, FINAL["item"]["text"] + "\n", ""))
        self.assertEqual(len(self.children), 1)

    def test_metadata_uses_only_thread_read_and_identity_fields(self) -> None:
        data = {
            "id": THREAD,
            "name": "public fixture",
            "preview": "public",
            "cwd": "/fixture",
            "source": "cli",
            "turns": ["not output"],
        }
        code, output, errors, _ = self.run_transport([{"thread": data}], ["--meta"])
        self.assertEqual(code, 0)
        self.assertEqual(
            json.loads(output), {k: data[k] for k in ("id", "name", "preview", "cwd", "source")}
        )
        self.assertEqual(errors, "")

    def test_metadata_refuses_missing_or_different_thread_identity(self) -> None:
        for data in [{}, {"id": None}, {"id": THREAD.replace("001", "002")}]:
            with self.subTest(data=data):
                code, output, errors, _ = self.run_transport([{"thread": data}], ["--meta"])
                self.assertEqual((code, output), (4, ""))
                self.assertIn("thread/read identity does not match", errors)

    def test_pagination_correlated_later_turn_and_exact_tokens(self) -> None:
        wrong_turn = entry("agent", "[re:other-marker] unrelated", "final_answer", "other")
        later_turn = entry("agent", f"[re:{MARKER}] after interruption", "final_answer", "turn-2")
        pages = Pages(
            [
                {"data": [wrong_turn, later_turn], "nextCursor": "older"},
                {"data": [COMMENTARY, ASK], "nextCursor": None},
            ]
        )
        selected = READER.since_marker(pages, THREAD, MARKER, 2)
        self.assertEqual(READER.final_reply(selected, MARKER).text, later_turn["item"]["text"])
        self.assertEqual(len(pages.calls), 2)
        self.assertEqual(pages.calls[1][1]["cursor"], "older")
        self.assertEqual({item.turn_id for item in selected}, {"turn-1", "turn-2", "other"})
        self.assertIsNone(
            READER.since_marker(
                Pages([{"data": [entry("user", f"[msg:{MARKER}-other]")]}]), THREAD, MARKER, 1
            )
        )

    def test_stale_reply_does_not_qualify_latest_ask(self) -> None:
        latest = entry("user", f"[msg:{MARKER}] reused marker", turn="turn-2")
        selected = READER.since_marker(Pages([{"data": [latest, FINAL, ASK]}]), THREAD, MARKER, 1)
        self.assertIsNone(READER.final_reply(selected, MARKER))

    def test_partial_unknown_and_unrelated_final_are_not_completion(self) -> None:
        for phase, text in [
            ("partial_answer", f"[re:{MARKER}] partial"),
            (None, f"[re:{MARKER}] unknown"),
            ("commentary", f"[re:{MARKER}] working"),
            ("final_answer", "[re:other] final"),
        ]:
            with self.subTest(phase=phase):
                selected = READER.since_marker(
                    Pages([{"data": [entry("agent", text, phase), ASK]}]), THREAD, MARKER, 1
                )
                self.assertIsNone(READER.final_reply(selected, MARKER))

    def test_malformed_schema_and_repeated_cursor_fail_closed(self) -> None:
        for result in [
            {},
            {"data": "not-array"},
            {"data": [None]},
            {"data": [{"item": {"type": "agentMessage"}}]},
        ]:
            with self.subTest(result=result):
                with self.assertRaises(READER.AppServerError):
                    READER.since_marker(Pages([result]), THREAD, MARKER, 1)
        with self.assertRaises(READER.AppServerError):
            READER.since_marker(Pages([{"data": [], "nextCursor": "same"}] * 2), THREAD, MARKER, 3)

    def test_initialization_close_bad_json_and_hang_always_reap_child(self) -> None:
        for mode in ["init-close", "bad-json", "init-hang"]:
            with self.subTest(mode=mode):
                code, output, errors, elapsed = self.run_transport(
                    [], ["--marker", MARKER, "--timeout", "0.1"], mode=mode
                )
                self.assertEqual((code, output), (4, ""))
                self.assertIn("app-server failure:", errors)
                self.assertLess(elapsed, 1.5)
                child = self.children[-1]
                self.assertIsNotNone(child.poll())
                self.assertTrue(child.stdin.closed)
                self.assertTrue(child.stdout.closed)
                with self.assertRaises(ProcessLookupError):
                    os.getpgid(child.pid)

    def test_inflight_read_respects_total_wait_deadline(self) -> None:
        code, output, errors, elapsed = self.run_transport(
            [], ["--marker", MARKER, "--wait", "0.15", "--timeout", "2"], mode="read-hang"
        )
        self.assertEqual((code, output), (4, ""))
        self.assertIn("timed out", errors)
        self.assertLess(elapsed, 1.5)

    def test_close_reaps_owned_descendant_after_leader_exits(self) -> None:
        fixture = "\n".join(
            [
                "import os, signal, time",
                "child = os.fork()",
                "if child == 0:",
                "    signal.signal(signal.SIGTERM, signal.SIG_IGN)",
                "    print(os.getpid(), flush=True)",
                "    time.sleep(10)",
                "else:",
                "    os._exit(0)",
            ]
        )
        process = ORIGINAL_POPEN(
            [sys.executable, "-I", "-c", fixture],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        self.children.append(process)
        server = READER.AppServer.__new__(READER.AppServer)
        server.process = process
        try:
            self.assertTrue(select.select([process.stdout], [], [], 2)[0])
            descendant = int(process.stdout.readline())
            self.assertEqual(os.getpgid(descendant), process.pid)
            process.wait(timeout=2)
            started = time.monotonic()
            server.close()
            self.assertLess(time.monotonic() - started, 1.5)
            deadline = time.monotonic() + 1
            while time.monotonic() < deadline:
                try:
                    os.kill(descendant, 0)
                except ProcessLookupError:
                    break
                time.sleep(0.01)
            with self.assertRaises(ProcessLookupError):
                os.kill(descendant, 0)
            self.assertTrue(process.stdin.closed)
            self.assertTrue(process.stdout.closed)
        finally:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait(timeout=2)
            process.stdin.close()
            process.stdout.close()

    def test_invalid_id_and_arguments_do_not_start_app_server(self) -> None:
        with patch.object(READER.subprocess, "Popen", side_effect=AssertionError("must not start")):
            with contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(READER.main(["invalid", "--meta"]), 4)
                for args in [
                    ["--marker", MARKER, "--wait", "nan"],
                    ["--marker", MARKER, "--wait", "-1"],
                    ["--marker", MARKER, "--interval", "0"],
                    ["--marker", MARKER, "--timeout", "inf"],
                    ["--marker", MARKER, "--pages", "0"],
                    ["--marker", "has space"],
                    ["--meta", "--wait", "1"],
                ]:
                    with self.subTest(args=args), self.assertRaises(SystemExit) as raised:
                        READER.main([THREAD, *args])
                    self.assertEqual(raised.exception.code, 2)

    def cancel_cli(self, mode: str, sig: signal.Signals) -> None:
        native = "\n".join(
            [
                "import json, os, sys, time",
                "for line in sys.stdin:",
                "    request = json.loads(line)",
                "    method = request.get('method')",
                f"    if method == 'initialize' and {mode!r} == 'initialize':",
                "        os.write(REPORT_FD, (str(os.getpid()) + chr(10)).encode())",
                "        time.sleep(30)",
                "    if method == 'initialize': result = {}",
                "    elif method == 'thread/read':",
                "        os.write(REPORT_FD, (str(os.getpid()) + chr(10)).encode())",
                "        time.sleep(30)",
                f"    elif method == 'thread/items/list': result = {{'data': [{ASK!r}]}}",
                "    else: continue",
                "    print(json.dumps({'id': request['id'], 'result': result}), flush=True)",
            ]
        )
        fixture = "\n".join(
            [
                "import os, runpy, subprocess, sys, time",
                "original = subprocess.Popen",
                "report = os.dup(sys.stdout.fileno())",
                f"native = {native!r}.replace('REPORT_FD', str(report))",
                "def spawn(argv, **kwargs):",
                "    global child",
                "    child = original([sys.executable, '-I', '-c', native], pass_fds=(report,), **kwargs)",
                "    return child",
                "subprocess.Popen = spawn",
                "sleep = time.sleep",
                "def polling_sleep(seconds):",
                "    os.write(report, (str(child.pid) + chr(10)).encode())",
                "    sleep(seconds)",
                "time.sleep = polling_sleep",
                "sys.argv = sys.argv[1:]",
                "runpy.run_path(sys.argv[0], run_name='__main__')",
            ]
        )
        args = ["--marker", MARKER, "--wait", "30", "--interval", "10"] if mode == "polling" else ["--meta"]
        process = ORIGINAL_POPEN(
            [sys.executable, "-I", "-B", "-c", fixture, str(SCRIPT), THREAD, *args],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            start_new_session=True,
        )
        child = None
        try:
            self.assertTrue(select.select([process.stdout], [], [], 3)[0])
            child = int(process.stdout.readline())
            self.assertEqual(os.getpgid(child), child)
            process.send_signal(sig)
            process.wait(timeout=3)
            deadline = time.monotonic() + 1
            while time.monotonic() < deadline:
                try:
                    os.kill(child, 0)
                except ProcessLookupError:
                    break
                time.sleep(0.01)
            with self.assertRaises(ProcessLookupError):
                os.kill(child, 0)
            self.assertEqual(process.returncode, 128 + sig)
        finally:
            if child is not None:
                try:
                    os.killpg(child, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            if process.poll() is None:
                process.kill()
            process.wait(timeout=3)
            process.stdout.close()
            process.stderr.close()

    def test_cli_normal_signals_reap_owned_app_server(self) -> None:
        for mode in ["initialize", "read", "polling"]:
            for sig in [signal.SIGINT, signal.SIGTERM]:
                with self.subTest(mode=mode, signal=sig):
                    self.cancel_cli(mode, sig)


if __name__ == "__main__":
    unittest.main(verbosity=2)
