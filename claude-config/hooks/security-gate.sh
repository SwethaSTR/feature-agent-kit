#!/bin/bash
# PreToolUse hook: block git commit if security scan or tests have not passed
# Receives tool data on stdin as JSON

INPUT=$(cat)
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null)

# Only intercept git commit commands
if echo "$COMMAND" | grep -q "git commit"; then
  # Check for scan-passed marker
  if [ -f ".claude/hooks/.scan-passed" ] && [ -f ".claude/hooks/.tests-passed" ]; then
    exit 0  # Both gates passed -- allow the commit
  else
    MISSING=""
    if [ ! -f ".claude/hooks/.scan-passed" ]; then
      MISSING="security scan"
    fi
    if [ ! -f ".claude/hooks/.tests-passed" ]; then
      [ -n "$MISSING" ] && MISSING="$MISSING and "
      MISSING="${MISSING}tests"
    fi
    echo "BLOCKED: Cannot commit until $MISSING pass." >&2
    echo "Run /scan and /test first, or use /dev for the full pipeline." >&2
    exit 2  # Exit code 2 = block the tool use
  fi
fi

# Allow all other bash commands
exit 0
