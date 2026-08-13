#!/usr/bin/env bash
# .claude/hooks/aar.sh
# Fires on Claude Code's SessionEnd hook. Writes a short After-Action-Review
# to .claude/aar-log/aar.md using the CLI's already-logged-in credentials —
# no ANTHROPIC_API_KEY needed as long as you've run `claude login` once on
# this machine (Pro/Max/Team subscription auth works fine here).
set -uo pipefail

INPUT="$(cat)"
SESSION_ID="$(echo "$INPUT" | jq -r '.session_id // "unknown"' 2>/dev/null)"
TRANSCRIPT="$(echo "$INPUT" | jq -r '.transcript_path // empty' 2>/dev/null)"

LOGDIR=".claude/aar-log"
LOGFILE="$LOGDIR/aar.md"
mkdir -p "$LOGDIR"

# Nothing to summarize if there's no transcript.
if [ -z "$TRANSCRIPT" ] || [ ! -f "$TRANSCRIPT" ]; then
  exit 0
fi

# Keep the prompt small: the last ~20k chars of the transcript is plenty of context.
TAIL_CONTENT="$(tail -c 20000 "$TRANSCRIPT" 2>/dev/null)"

PROMPT="You are writing a short After-Action-Review (AAR) for a coding session.
Read the transcript excerpt below and produce a summary with these headers:
What we did, What worked, What to improve, Follow-ups.
Keep it under 200 words total.

Transcript excerpt:
${TAIL_CONTENT}"

SUMMARY="$(claude -p "$PROMPT" --output-format text 2>/dev/null)"

if [ -z "$SUMMARY" ]; then
  SUMMARY="(AAR skipped: \`claude\` CLI unavailable or not logged in on this machine — run \`claude login\` once to enable this.)"
fi

{
  echo ""
  echo "## Session ${SESSION_ID} — $(date -u +"%Y-%m-%d %H:%M UTC")"
  echo ""
  echo "$SUMMARY"
  echo ""
} >> "$LOGFILE"

exit 0
