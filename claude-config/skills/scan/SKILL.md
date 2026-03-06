---
name: scan
description: "Dual security scan using Snyk CLI and TR MCP Code Scanner. Both must pass."
---

# Security Scan

Run comprehensive security scanning on the current project.

## Scan Process

### Scanner 1: TR MCP Code Scanner

Use the MCP tool to scan the project:
```
mcp__tr-code-scan-mcp__scan_project with project_directory = <current project root>
```

If you want to scan specific files only:
```
mcp__tr-code-scan-mcp__scan_files with files = [<list of file paths>]
```

### Scanner 2: Snyk CLI

Run both code and dependency scans:

```bash
# Auto-detect Snyk CLI location (check PATH first, then common install locations)
SNYK_CMD=$(command -v snyk 2>/dev/null \
  || echo "$HOME/AppData/Local/snyk/snyk-cli/snyk-win.exe" \
  || echo "$HOME/AppData/Local/snyk/vscode-cli/snyk-win.exe")

# Code scan (SAST) - finds code quality and security issues
"$SNYK_CMD" code test 2>&1 || true

# Dependency scan (SCA) - finds vulnerable dependencies
"$SNYK_CMD" test 2>&1 || true

# If Snyk is NOT found, print warning and continue (TR MCP scanner alone is sufficient)
```

### Results Analysis

Parse output from both scanners and categorize findings by severity.

## Output Format

```
## Security Scan Results

### TR MCP Scanner
- Total Issues: X
- Critical: X | High: X | Medium: X | Low: X
- Details: <list top issues>

### Snyk Code (SAST)
- Total Issues: X
- Critical: X | High: X | Medium: X | Low: X
- Details: <list top issues>

### Snyk Dependencies (SCA)
- Total Vulnerabilities: X
- Critical: X | High: X | Medium: X | Low: X
- Details: <list top vulnerable packages>

### Overall Verdict: PASS / FAIL
```

## Gate Decision

- **PASS** (zero critical/high from BOTH scanners):
  - Create marker: `mkdir -p .claude/hooks && touch .claude/hooks/.scan-passed`
  - Print "Security scan PASSED"

- **FAIL** (any critical/high found):
  - Attempt auto-remediation using `mcp__tr-code-scan-mcp__remediate`
  - For Snyk dependency issues: suggest version upgrades
  - For Snyk code issues: fix the code directly
  - Re-scan after remediation
  - Report final status

## Auto-Remediation

If issues are found and you can fix them:
1. Use `mcp__tr-code-scan-mcp__remediate` for TR scanner issues
2. For dependency vulnerabilities: update the package version in package.json/requirements.txt/pom.xml
3. For code issues: fix the source code directly
4. Re-run both scans to verify the fix
