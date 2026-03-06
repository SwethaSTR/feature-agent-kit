#!/bin/bash
# PostToolUse hook: auto-format files after Claude edits them
# Receives tool data on stdin as JSON

# Read the file path from stdin JSON
INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // .tool_input.filePath // empty' 2>/dev/null)

if [ -z "$FILE_PATH" ] || [ ! -f "$FILE_PATH" ]; then
  exit 0  # No file to format, continue silently
fi

# Detect file type and format accordingly
case "$FILE_PATH" in
  *.py)
    if command -v black &>/dev/null; then
      black --quiet --line-length 88 "$FILE_PATH" 2>/dev/null
    fi
    if command -v isort &>/dev/null; then
      isort --quiet --profile black "$FILE_PATH" 2>/dev/null
    fi
    ;;
  *.js|*.jsx|*.ts|*.tsx|*.json|*.css|*.scss|*.html)
    if command -v npx &>/dev/null && [ -f "node_modules/.bin/prettier" ]; then
      npx prettier --write "$FILE_PATH" 2>/dev/null
    fi
    ;;
  *.java)
    if command -v google-java-format &>/dev/null; then
      google-java-format --replace "$FILE_PATH" 2>/dev/null
    fi
    ;;
esac

exit 0  # Always succeed -- formatting is best-effort
