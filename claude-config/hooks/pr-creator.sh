#!/bin/bash
# Create a PR with structured description
# Usage: bash .claude/hooks/pr-creator.sh "<title>" "<summary>"

TITLE="${1:-AI-generated changes}"
SUMMARY="${2:-Automated code changes by Claude Code AI Development Agent}"

# Detect base branch
BASE_BRANCH=$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@')
BASE_BRANCH="${BASE_BRANCH:-main}"
CURRENT_BRANCH=$(git branch --show-current)

# Safety: never create PR from main/master
if [ "$CURRENT_BRANCH" = "main" ] || [ "$CURRENT_BRANCH" = "master" ]; then
  echo "ERROR: Cannot create PR from main/master branch."
  echo "Create a feature branch first: git checkout -b ai/<description>"
  exit 1
fi

echo "========================================="
echo "  CREATING PULL REQUEST"
echo "========================================="
echo "Branch: $CURRENT_BRANCH -> $BASE_BRANCH"
echo ""

# Push branch
echo "Pushing branch..."
git push -u origin "$CURRENT_BRANCH" 2>&1
PUSH_EXIT=$?

if [ $PUSH_EXIT -ne 0 ]; then
  echo "ERROR: Failed to push branch"
  exit 1
fi

# Build quality check status
SCAN_STATUS="NOT RUN"
TEST_STATUS="NOT RUN"
[ -f ".claude/hooks/.scan-passed" ] && SCAN_STATUS="PASSED"
[ -f ".claude/hooks/.tests-passed" ] && TEST_STATUS="PASSED"

# Get changed files
FILES_CHANGED=$(git diff --name-only "$BASE_BRANCH"..."$CURRENT_BRANCH" 2>/dev/null | head -20)

# Create PR
echo "Creating PR..."
gh pr create \
  --title "$TITLE" \
  --base "$BASE_BRANCH" \
  --body "$(cat <<EOF
## Summary
$SUMMARY

## Quality Checks
| Check | Status |
|-------|--------|
| Security Scan (Snyk + TR MCP) | $SCAN_STATUS |
| Tests | $TEST_STATUS |

## Files Changed
\`\`\`
$FILES_CHANGED
\`\`\`

---
Generated with **Claude Code AI Development Agent**

Co-Authored-By: Claude Code <noreply@anthropic.com>
EOF
)" 2>&1

PR_EXIT=$?

if [ $PR_EXIT -eq 0 ]; then
  echo ""
  echo "PR created successfully!"
  # Clean up markers
  rm -f .claude/hooks/.scan-passed .claude/hooks/.tests-passed 2>/dev/null
else
  echo ""
  echo "ERROR: Failed to create PR (exit code: $PR_EXIT)"
fi

exit $PR_EXIT
