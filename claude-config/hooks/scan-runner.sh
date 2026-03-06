#!/bin/bash
# Run Snyk security scans and report results
# Usage: bash .claude/hooks/scan-runner.sh [project-directory]
# Note: TR MCP scanner should be invoked via MCP tools, not this script

PROJECT_DIR="${1:-.}"
SNYK_CLI="C:\\Users\\6128787\\AppData\\Local\\snyk\\vscode-cli\\snyk-win.exe"

cd "$PROJECT_DIR" || exit 1

echo "========================================="
echo "  SNYK SECURITY SCAN"
echo "========================================="
echo ""

echo "--- Snyk Code Scan (SAST) ---"
SNYK_CODE=$("$SNYK_CLI" code test --json 2>/dev/null)
SNYK_CODE_EXIT=$?

if [ $SNYK_CODE_EXIT -eq 0 ]; then
  echo "Status: CLEAN (no issues found)"
else
  echo "Status: Issues detected (exit code: $SNYK_CODE_EXIT)"
fi
echo ""

echo "--- Snyk Dependency Scan (SCA) ---"
SNYK_DEPS=$("$SNYK_CLI" test --json 2>/dev/null)
SNYK_DEPS_EXIT=$?

if [ $SNYK_DEPS_EXIT -eq 0 ]; then
  echo "Status: CLEAN (no vulnerabilities)"
else
  echo "Status: Vulnerabilities detected (exit code: $SNYK_DEPS_EXIT)"
fi
echo ""

# Parse results for critical/high severity
CODE_CRITICAL=0
CODE_HIGH=0
DEP_CRITICAL=0
DEP_HIGH=0

if command -v jq &>/dev/null; then
  CODE_CRITICAL=$(echo "$SNYK_CODE" | jq '[.runs[]?.results[]? | select(.level=="error")] | length' 2>/dev/null || echo "0")
  CODE_HIGH=$(echo "$SNYK_CODE" | jq '[.runs[]?.results[]? | select(.level=="warning")] | length' 2>/dev/null || echo "0")
  DEP_CRITICAL=$(echo "$SNYK_DEPS" | jq '[.vulnerabilities[]? | select(.severity=="critical")] | length' 2>/dev/null || echo "0")
  DEP_HIGH=$(echo "$SNYK_DEPS" | jq '[.vulnerabilities[]? | select(.severity=="high")] | length' 2>/dev/null || echo "0")
fi

TOTAL_CRITICAL=$((CODE_CRITICAL + DEP_CRITICAL))
TOTAL_HIGH=$((CODE_HIGH + DEP_HIGH))

echo "========================================="
echo "  SCAN SUMMARY"
echo "========================================="
echo "Critical: $TOTAL_CRITICAL"
echo "High:     $TOTAL_HIGH"
echo ""

if [ "$TOTAL_CRITICAL" -eq 0 ] && [ "$TOTAL_HIGH" -eq 0 ]; then
  echo "RESULT: PASS"
  mkdir -p .claude/hooks 2>/dev/null
  touch .claude/hooks/.scan-passed 2>/dev/null
  exit 0
else
  echo "RESULT: FAIL - Fix critical/high issues before proceeding"
  exit 1
fi
