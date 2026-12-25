#!/bin/zsh
# Sandboxed (Bash run_in_background): wake a Claude session when a Codex reply for it reaches the shared inbox.
# Usage: codex-inbox-notify.zsh <max-seconds> <marker-prefix>
# The Codex Stop hook, or the polling fallback, writes each reply to $AGENT_CHANNEL_STATE/codex-replies (default
# ~/.local/state/agent-channel/codex-replies). This reports every file there whose name starts with <marker-prefix>
# (use your session tag, as in "fbee0c-") and whose name and modification time it has not reported yet, prints it,
# records it, and exits, so the harness notifies the session. Re-arm it after each report.
# The record lives where the session's own sandbox can write: $AGENT_CHANNEL_REGISTRY, default
# $TMPDIR/agent-channel-<marker-prefix>reported. Exits without output at the deadline. Never writes the inbox.
set -u
max=${1:?max seconds}; prefix=${2:?marker prefix, for example fbee0c-}
INBOX=${AGENT_CHANNEL_STATE:-$HOME/.local/state/agent-channel}/codex-replies
REG=${AGENT_CHANNEL_REGISTRY:-${TMPDIR:-/tmp}/agent-channel-${prefix}reported}
touch $REG
end=$(( $(date +%s) + max ))
while [ $(date +%s) -lt $end ]; do
  new=()
  for f in $INBOX/${prefix}*.md(N) $INBOX/${prefix}*.pending(N); do
    grep -qxF -- "${f:t}|$(stat -f %m $f)" $REG || new+=($f)
  done
  if (( ${#new} )); then
    sleep 2
    for f in $new; do print -r -- "==== $f"; cat $f; print -r -- "${f:t}|$(stat -f %m $f)" >> $REG; done
    exit 0
  fi
  sleep 20
done
print -r -- "no new reply within $max s"
