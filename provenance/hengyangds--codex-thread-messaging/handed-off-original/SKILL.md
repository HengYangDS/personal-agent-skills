---
name: codex-thread-messaging
description: Use when a Claude Code session must ask an existing Codex thread something and read its reply, for example the Codex Desktop thread that holds a Work Lane another task depends on, or when coordinating work between Claude sessions and Codex threads on the same machine.
---

# Codex Thread Messaging

Send a message into an existing Codex thread with the official `codex queue` command, then read the thread's reply through the Codex app-server protocol. Codex has no supported push back into a Claude session, so the sender reads the reply itself.

This Skill is for conversations with threads that already exist. To start new Codex work, use the `codex` Skill. To message another Claude session, use the native cross-session messaging tools.

## Find the thread

- A Work Lane held by Codex names its thread in `ethos lane status --json` under `foreign_work_lanes[].lease.holder_ref`, for example `agent:codex:thread:<uuid>` or `codex:openai:task:<uuid>`. The UUID is the thread id.
- Read a thread's name and first prompt before writing to it:

```bash
python3 -I scripts/read_codex_thread.py <uuid> --meta
```

- One session asks one thread about one topic. Before asking, search the other sessions' transcripts for `--thread <uuid>` or the topic, and leave an existing conversation to its owner.

## Send

Run the command from the Terminal panel; the Bash sandbox may block Codex's network and state writes.

```bash
codex queue --thread <uuid> --message "<text>"
```

The command prints `Queued message <id> for thread <uuid>` and returns at once. The thread receives the message at its next step inside the turn it is running, or as a new turn when it is idle. Busy threads took 5 to 11 minutes in practice.

Write each message so it stands alone:

- Start with the sending session's title and id and a unique marker such as `[msg:<session>-<topic>]`, and ask for `[re:<marker>]` at the start of the reply.
- Say that the user's instructions to the thread take precedence over the message.
- Keep one topic per message, state exactly what you need answered, and never include credentials or tokens.

## Read the reply

```bash
python3 -I scripts/read_codex_thread.py <uuid> --marker <marker>
python3 -I scripts/read_codex_thread.py <uuid> --marker <marker> --wait 3600 --interval 120
```

The script starts a short-lived `codex app-server`, pages `thread/items/list` newest first until the user message that carries the marker, and prints only user and agent messages from there. Tool calls, their output and reasoning are never printed. Exit code 0 means a reply was found, 2 that the deadline passed without one, 3 that the marked message is not delivered yet and 4 that the app-server failed.

Run the `--wait` form as a background command so the session resumes when the reply arrives. `codex app-server` writes under `~/.codex`; when the Bash sandbox cannot write there the script exits 4 with "app-server closed before responding", and the Terminal panel is the place to run it.

`thread/turns/list` with its summary view does not show a queued message that was delivered inside a running turn, which is why the script pages the items.

## Codex to Claude

A Codex thread, or any script, can post into a Claude Code session's inbox socket. The path is the session's `CLAUDE_CODE_MESSAGING_SOCKET`, shown as `Peer address` in `/status` with a `uds:` prefix. The post is one JSON line:

```bash
printf '%s\n' '{"type":"user","message":{"role":"user","content":"<text>"}}' | nc -w 2 -U <socket>
```

The receiving session applies its inbound controls. A session in bypass-permissions mode holds such a post for approval, and the desktop app cannot show that dialog, so the post expires unseen. Prefer the read path above, and never hand `CLAUDE_CODE_MESSAGING_TOKEN` to another agent.

## Limits

- The read path depends on the app-server schema that Codex marks experimental. It was verified with codex-cli 0.162.1; after an upgrade, compare `codex app-server generate-json-schema --out <dir>` with the fields the script reads.
- A reply proves what the thread said, not what it did. Check refs, files or lane state before acting on a reported result.
- Upstream requests that would replace the script: openai/codex#54252 for reading a queued message's reply, anthropics/claude-code#102365 for reading a local session's replies.
