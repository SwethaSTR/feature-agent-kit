#!/bin/bash
# ============================================================================
# AI Development Agent - Setup Script
# Run this once to install the agent on your machine.
# Usage: bash setup.sh
# ============================================================================

set -e

echo "============================================"
echo "  AI Development Agent - Setup"
echo "============================================"
echo ""

CLAUDE_DIR="$HOME/.claude"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE_DIR="$SCRIPT_DIR/claude-config"

# Step 1: Check prerequisites
echo "[1/5] Checking prerequisites..."

MISSING=""

if ! command -v git &>/dev/null; then
  MISSING="$MISSING git"
fi

if ! command -v gh &>/dev/null; then
  MISSING="$MISSING gh"
fi

if ! command -v node &>/dev/null; then
  MISSING="$MISSING node"
fi

if ! command -v python &>/dev/null && ! command -v python3 &>/dev/null; then
  MISSING="$MISSING python"
fi

if [ -n "$MISSING" ]; then
  echo "  MISSING:$MISSING"
  echo "  Please install these tools first, then re-run setup.sh"
  exit 1
fi

echo "  git: $(git --version | head -1)"
echo "  gh: $(gh --version | head -1)"
echo "  node: $(node --version)"
echo "  python: $(python --version 2>&1 || python3 --version 2>&1)"
echo ""

# Step 2: Install Claude Code CLI
echo "[2/5] Installing Claude Code CLI..."
if command -v claude &>/dev/null; then
  echo "  Already installed: $(claude --version 2>&1 || echo 'installed')"
else
  npm install -g @anthropic-ai/claude-code 2>&1
  echo "  Installed successfully"
fi
echo ""

# Step 3: Install Python tools
echo "[3/5] Installing Python tools (black, isort, pytest, pytest-cov)..."
pip install black isort pytest pytest-cov 2>&1 | tail -1
echo ""

# Step 4: Copy agent configuration
echo "[4/5] Installing agent configuration to $CLAUDE_DIR ..."

# Create directories
mkdir -p "$CLAUDE_DIR/hooks"
mkdir -p "$CLAUDE_DIR/skills/dev"
mkdir -p "$CLAUDE_DIR/skills/review"
mkdir -p "$CLAUDE_DIR/skills/scan"
mkdir -p "$CLAUDE_DIR/skills/test"
mkdir -p "$CLAUDE_DIR/skills/pr"

# Copy CLAUDE.md (agent brain)
cp "$SOURCE_DIR/CLAUDE.md" "$CLAUDE_DIR/CLAUDE.md"
echo "  Copied CLAUDE.md"

# Copy settings.json (only if it doesn't exist — don't overwrite user's existing config)
if [ ! -f "$CLAUDE_DIR/settings.json" ]; then
  cp "$SOURCE_DIR/settings.json" "$CLAUDE_DIR/settings.json"
  echo "  Copied settings.json"
else
  echo "  settings.json already exists — skipped (merge manually if needed)"
fi

# Copy hooks
cp "$SOURCE_DIR/hooks/"*.sh "$CLAUDE_DIR/hooks/"
chmod +x "$CLAUDE_DIR/hooks/"*.sh
echo "  Copied 6 hook scripts"

# Copy skills
cp "$SOURCE_DIR/skills/dev/SKILL.md" "$CLAUDE_DIR/skills/dev/"
cp "$SOURCE_DIR/skills/review/SKILL.md" "$CLAUDE_DIR/skills/review/"
cp "$SOURCE_DIR/skills/scan/SKILL.md" "$CLAUDE_DIR/skills/scan/"
cp "$SOURCE_DIR/skills/test/SKILL.md" "$CLAUDE_DIR/skills/test/"
cp "$SOURCE_DIR/skills/pr/SKILL.md" "$CLAUDE_DIR/skills/pr/"
echo "  Copied 5 skill definitions"
echo ""

# Step 5: Verify authentication
echo "[5/5] Checking authentication..."

if gh auth status &>/dev/null; then
  echo "  GitHub CLI: Authenticated"
else
  echo "  GitHub CLI: NOT authenticated"
  echo "  Run 'gh auth login' to authenticate"
fi

SNYK_FOUND=""
if command -v snyk &>/dev/null; then
  SNYK_FOUND="snyk"
elif [ -f "$HOME/AppData/Local/snyk/snyk-cli/snyk-win.exe" ]; then
  SNYK_FOUND="$HOME/AppData/Local/snyk/snyk-cli/snyk-win.exe"
elif [ -f "$HOME/AppData/Local/snyk/vscode-cli/snyk-win.exe" ]; then
  SNYK_FOUND="$HOME/AppData/Local/snyk/vscode-cli/snyk-win.exe"
fi

if [ -n "$SNYK_FOUND" ]; then
  echo "  Snyk CLI: Found at $SNYK_FOUND"
  if "$SNYK_FOUND" test --help &>/dev/null 2>&1; then
    echo "  Snyk Auth: Checking..."
    if "$SNYK_FOUND" whoami --experimental &>/dev/null 2>&1 || "$SNYK_FOUND" test 2>&1 | grep -q "Tested"; then
      echo "  Snyk Auth: Authenticated"
    else
      echo "  Snyk Auth: NOT authenticated"
      echo "  Run: $SNYK_FOUND auth"
      echo "  Or set token: $SNYK_FOUND config set api=<YOUR_TOKEN>"
      echo "  Get token at: https://app.snyk.io/account"
    fi
  fi
else
  echo "  Snyk CLI: Not found (optional — TR MCP scanner will still work)"
  echo "  To install: npm install -g snyk && snyk auth"
fi

echo ""
echo "============================================"
echo "  Setup Complete!"
echo "============================================"
echo ""
echo "  How to use:"
echo "  1. cd into any project repo"
echo "  2. Run: claude"
echo "  3. Type your requirement, e.g.:"
echo "     'Add a health check endpoint'"
echo ""
echo "  The agent will automatically:"
echo "    - Learn the project context"
echo "    - Write the code"
echo "    - Review it"
echo "    - Scan for vulnerabilities"
echo "    - Generate and run tests"
echo "    - Create a PR on GitHub"
echo ""
echo "  Slash commands (optional):"
echo "    /dev    - Full pipeline"
echo "    /review - Code review only"
echo "    /scan   - Security scan only"
echo "    /test   - Run tests only"
echo "    /pr     - Create PR only"
echo "============================================"
