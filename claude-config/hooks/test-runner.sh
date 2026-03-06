#!/bin/bash
# Detect language and run appropriate test framework
# Usage: bash .claude/hooks/test-runner.sh [project-directory]

PROJECT_DIR="${1:-.}"
cd "$PROJECT_DIR" || exit 1

# Detect language
LANG="unknown"
if [ -f "pom.xml" ] || [ -f "build.gradle" ]; then
  LANG="java"
elif [ -f "tsconfig.json" ]; then
  LANG="typescript"
elif [ -f "package.json" ]; then
  LANG="javascript"
elif [ -f "requirements.txt" ] || [ -f "pyproject.toml" ] || [ -f "setup.py" ] || [ -f "setup.cfg" ]; then
  LANG="python"
fi

echo "========================================="
echo "  TEST EXECUTION"
echo "========================================="
echo "Detected Language: $LANG"
echo ""

case "$LANG" in
  python)
    echo "Running pytest..."
    echo ""
    if command -v python &>/dev/null; then
      python -m pytest --tb=short -v 2>&1
      TEST_EXIT=$?
    else
      echo "ERROR: python not found in PATH"
      TEST_EXIT=1
    fi
    ;;
  javascript|typescript)
    echo "Running test suite..."
    echo ""
    if [ -f "node_modules/.bin/vitest" ]; then
      npx vitest run 2>&1
      TEST_EXIT=$?
    elif [ -f "node_modules/.bin/jest" ]; then
      npx jest --verbose 2>&1
      TEST_EXIT=$?
    elif grep -q '"test"' package.json 2>/dev/null; then
      npm test 2>&1
      TEST_EXIT=$?
    else
      echo "ERROR: No test runner found (install jest or vitest)"
      TEST_EXIT=1
    fi
    ;;
  java)
    echo "Running Maven tests..."
    echo ""
    if command -v mvn &>/dev/null; then
      mvn test -Dsurefire.useFile=false 2>&1
      TEST_EXIT=$?
    else
      echo "ERROR: mvn not found in PATH"
      TEST_EXIT=1
    fi
    ;;
  *)
    echo "ERROR: Could not detect project language."
    echo "Ensure one of these exists: requirements.txt, package.json, pom.xml"
    TEST_EXIT=1
    ;;
esac

echo ""
echo "========================================="
if [ $TEST_EXIT -eq 0 ]; then
  echo "  RESULT: PASS"
  mkdir -p .claude/hooks 2>/dev/null
  touch .claude/hooks/.tests-passed 2>/dev/null
else
  echo "  RESULT: FAIL"
fi
echo "========================================="

exit $TEST_EXIT
