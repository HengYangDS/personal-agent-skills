#!/bin/zsh
# Mark every reply already in the shared inbox for <marker-prefix> as reported, so the notifier wakes only on new ones.
# Usage: codex-inbox-seed.zsh <marker-prefix>
set -u
prefix=${1:?marker prefix}
INBOX=${AGENT_CHANNEL_STATE:-$HOME/.local/state/agent-channel}/codex-replies
REG=${AGENT_CHANNEL_REGISTRY:-${TMPDIR:-/tmp}/agent-channel-${prefix}reported}
touch $REG
for f in $INBOX/${prefix}*.md(N) $INBOX/${prefix}*.pending(N); do
  line="${f:t}|$(stat -f %m $f)"
  grep -qxF -- "$line" $REG || print -r -- "$line" >> $REG
done
cat $REG
