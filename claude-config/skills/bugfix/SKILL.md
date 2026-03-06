---
name: bugfix
description: "AI bug investigation and fix pipeline: investigate -> root cause -> fix -> regression test -> scan -> test -> PR"
---

# AI Bug Fix Pipeline

Execute the bug fix pipeline for the given bug report. This is a specialized pipeline that starts with **investigation**, not planning.

## IMPORTANT: Follow these stages IN ORDER. Do NOT skip any stage.

Initialize: `retry_count = 0`, `max_retries = 3`

---

### Stage 0: BUG CONTEXT GATHERING

Ask the user for bug context:

```text
=== BUG CONTEXT ===

Describe the bug. The more detail, the faster I fix it:

0. TARGET REPOSITORY (REQUIRED)
   - Which repo is the bug in?

1. BUG DETAILS
   - What is the expected behavior?
   - What is the actual behavior?
   - Steps to reproduce?

2. ERROR EVIDENCE
   - Error messages or stack traces?
   - Log snippets?
   - Screenshots?

3. ENVIRONMENT
   - Which environment? (local / dev / staging / prod)
   - OS / browser / version?

4. TICKET REFERENCE
   - Jira / ADO ticket link?

5. KNOWN CLUES
   - When did it start happening?
   - Recent changes that might be related?
   - Does it happen consistently or intermittently?

(Type "none" for items 1-5 if you just want me to investigate from the description,
 but item 0 — TARGET REPOSITORY — is always required.)
=== Waiting for your input... ===
```

**STOP HERE. Wait for user response.**

---

### Stage 1: INVESTIGATE

1. **Scan the codebase** — Read the project structure, entry points, and modules related to the bug
2. **Trace the code path** — Follow the execution flow from the user's reproduction steps:
   - Entry point (route/handler/controller) → service → model → DB/external call
   - Read EVERY file in the path, not just the first one
3. **Check recent changes** — Run `git log --oneline -20` and `git diff HEAD~5` to see recent modifications
4. **Read existing tests** — Check if tests exist for the buggy code path. Do they pass? Do they cover the failing scenario?
5. **Reproduce** — If the project has a test framework, try to write a failing test that reproduces the bug
6. **Identify root cause** — Print findings:

```text
=== INVESTIGATION RESULTS ===

BUG: <one-line summary>

CODE PATH TRACED:
  1. <file:line> — <what happens>
  2. <file:line> — <what happens>
  3. <file:line> — *** ROOT CAUSE HERE ***
  ...

ROOT CAUSE: <specific explanation of why the bug happens>

EVIDENCE:
  - <code snippet or logic that proves the root cause>
  - <test result or log output>

FIX APPROACH: <what needs to change and why>

FILES TO MODIFY:
  - <file> — <what changes>
  ...

=== Proceed with fix? (yes / no / different approach) ===
```

**STOP HERE. Wait for user confirmation.**

---

### Stage 2: FIX

1. **Apply the fix** — Modify only the minimum code necessary to fix the root cause
2. **Add regression test** — Write a test that:
   - Fails WITHOUT the fix (proves the bug existed)
   - Passes WITH the fix (proves the fix works)
   - Covers the exact scenario from the bug report
3. **Check for related bugs** — If the root cause could affect other code paths, check and fix those too
4. Print summary of changes

---

### Stage 3: SELF-REVIEW

1. Re-read EVERY file you modified
2. Verify:
   - Fix actually addresses the root cause (not a band-aid)
   - No new bugs introduced
   - No regressions in surrounding code
   - Regression test is meaningful (not just a stub)
3. Score on the standard 10-category scorecard
4. **GATE**: Average score >= 7.0

---

### Stage 4: SECURITY SCAN

Run BOTH scanners:

**Scanner 1 - TR MCP:**
```
Use mcp__tr-code-scan-mcp__scan_project with the project directory path
```

**Scanner 2 - Snyk CLI:**
```bash
snyk code test 2>&1 || true
snyk test 2>&1 || true
```

- **GATE**: Zero critical/high vulnerabilities
- On success: `mkdir -p .claude/hooks && touch .claude/hooks/.scan-passed`

---

### Stage 5: TEST EXECUTION

1. **Run the regression test first** — Confirm it passes
2. **Run ALL existing tests** — Confirm zero regressions
3. Detect language and run:
   - Python: `python -m pytest --tb=short -v --cov=. --cov-report=term-missing`
   - JS/TS: `npx jest --verbose --coverage` OR `npx vitest run --coverage`
   - Java: `mvn test -Dsurefire.useFile=false`
4. **GATE**: ALL tests pass (new + existing)
5. On success: `mkdir -p .claude/hooks && touch .claude/hooks/.tests-passed`

---

### Stage 6: PR CREATION

1. `git checkout -b ai/fix-<short-description>`
2. `git add <file1> <file2> ...` (NEVER git add -A)
3. Commit:
   ```bash
   git commit -m "$(cat <<'EOF'
   fix: <description of what was fixed>

   Root cause: <one-line explanation>

   Co-Authored-By: Claude Code <noreply@anthropic.com>
   EOF
   )"
   ```
4. `git push -u origin ai/fix-<short-description>`
5. Create PR:
   ```bash
   gh pr create --title "fix: <title>" --body "$(cat <<'EOF'
   ## Bug Fix

   **Bug:** <description>
   **Root Cause:** <explanation>
   **Fix:** <what was changed and why>

   ## Quality Checks
   | Check | Status |
   |-------|--------|
   | Code Review Score | X.X/10 |
   | Security Scan (Snyk + TR MCP) | PASSED |
   | Tests | X passed, 0 failed |
   | Regression Test | ADDED |

   ## Files Changed
   <list each file with what changed>

   ## Regression Test
   - `<test file>` — Tests that the specific bug scenario no longer occurs

   ---
   Generated with **Claude Code AI Development Agent** (`/bugfix`)
   EOF
   )"
   ```
6. Clean up: `rm -f .claude/hooks/.scan-passed .claude/hooks/.tests-passed`
7. Print the PR URL and outcome report

---

### ABORT Procedure (if retry_count >= 3)

1. Print a failure report listing which stage failed and why
2. Clean up: delete feature branch if created, remove marker files
3. Suggest manual steps the user can take
