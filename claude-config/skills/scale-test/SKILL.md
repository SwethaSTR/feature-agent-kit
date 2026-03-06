---
name: scale-test
description: "Analyse TR Scale Test failures for Cobalt Static Content. Prompts for user approval before every action. Supports Full Scale (TR framework) and Mini Scale (JMeter/local) modes."
---

# Scale Test Skill

Investigate TR Scale Test failures and prepare reproduction/validation steps for Cobalt Static Content.

**MANDATORY: Stop and ask user approval at EVERY gate marked [STOP]. Never proceed past a gate without explicit user approval.**

---

## STAGE 0 — GATHER CONTEXT [STOP]

Ask the user ONE question at a time using AskUserQuestion:

**Q1: Do you have existing scale test results to analyse?**

- Yes — paste the error output / log
- No — I need guidance to run a new test

**Q2: Which feature / flow failed?**

- e.g. `WLDocumentCases`, `SmartBrowse`, `WLSearch`

**Q3: Which environment?**

- QED (`j1.next.qed.westlaw.com`)
- Production (`next.westlaw.com`)
- Local (`localhost:8443`)

Print summary and **STOP**:

```
=== SCALE TEST CONTEXT ===
Has results:  YES / NO
Feature:      <flow name>
Environment:  <URL>
=== Proceed to analysis? ===
```

---

## STAGE 1 — ANALYSE EXISTING FAILURE [STOP]

When the user provides error output, extract and analyse these fields:

### Parse the failure output

| Field                   | What to extract                                                  |
| ----------------------- | ---------------------------------------------------------------- |
| **Missing selector**    | CSS selector in `no such element` error                          |
| **Failed step**         | Scale test step name (e.g. `Verify Smart Browse result appears`) |
| **Console errors**      | All `SEVERE` lines from JavaScript console                       |
| **Framework exception** | Full exception message and type                                  |
| **Test parameters**     | Semicolon-separated params at end of output                      |
| **Source file**         | JS bundle URL where the error originates                         |

### Correlate selector with source code

For each missing CSS selector (e.g. `.co_smartBrowsePillText`):

1. Search JS files:

```bash
grep -r "co_smartBrowsePillText" \
  "Products/WestlawNext/js" \
  "Platform/js" \
  --include="*.js" -l 2>/dev/null
```

2. Search SCSS for display rules that gate visibility:

```bash
grep -r "co_smartBrowsePillText\|smartBrowseBadge\|co_smartBrowseEnabled" \
  --include="*.scss" -l 2>/dev/null
```

3. Check recent commits that touched these files:

```bash
git log --oneline -10 -- \
  "Products/WestlawNext/js/Document/Widget/SmartBrowseToggleButtonWidget.js" \
  "Products/WestlawNext/js/Indigo/Document/Widget/IndigoToc/IndigoToc.js" \
  "Products/WestlawNext/js/Indigo/Document/Widget/IndigoToc/SmartBrowseDataProcessor.js"
```

### Identify root cause category

| Category                     | Symptoms                                                             |
| ---------------------------- | -------------------------------------------------------------------- |
| **Timing / race condition**  | Element in DOM but hidden; body class not yet applied                |
| **Page reload too slow**     | Spinner still showing; threshold exceeded; renderer timeout 60s      |
| **JavaScript crash**         | `Uncaught DOMException: timed out`; renderer timeout                 |
| **TOC request failure**      | `Status code: -1`; TOC fetch aborted under load                      |
| **Body class not applied**   | `co_smartBrowseEnabled` never added; `display:none` never overridden |
| **Element selector changed** | CSS class renamed or removed in a recent PR                          |

Print analysis and **STOP**:

```
=== FAILURE ANALYSIS ===
Missing element:   <CSS selector>
Expected in:       <DOM location — document body / TOC panel>
Hidden by CSS:     YES (.co_smartBrowseEnabled not on body) / NO
Root cause:        <category + file:line evidence>

Console errors:
  SEVERE: <error 1>
  SEVERE: <error 2>

Code path that should make element visible:
  1. <step>
  2. <step>
  3. <step>

Race condition / failure point:
  <exactly where the chain breaks>

=== Does this match your understanding? Proceed to fix recommendation? ===
```

---

## STAGE 2 — FIX RECOMMENDATION [STOP]

Based on the analysis, present fix options clearly.

For each option show:

- **What it changes** (file, method, lines)
- **Why it fixes the issue**
- **Risk level**

Print and **STOP**:

```
=== FIX OPTIONS ===

Option A: <name>
  File:    <path>
  Change:  <description>
  Why:     <explanation>
  Risk:    Low / Medium / High

Option B: <name>
  File:    <path>
  Change:  <description>
  Why:     <explanation>
  Risk:    Low / Medium / High

Recommended: Option <X> because <reason>

=== Which option should I implement? (A / B / Both / Neither) ===
```

**STOP. Wait for explicit user choice.**

---

## STAGE 3 — PRE-FIX BASELINE [STOP]

Before implementing any fix, run existing unit tests as baseline:

```bash
# Run SmartBrowse-specific tests only
npx jest --testPathPattern="SmartBrowse" --verbose 2>&1 | tail -30
```

Or if using QUnit/Karma:

```bash
# Check package.json for available test scripts
cat package.json | grep -A 30 '"scripts"'
```

Print baseline and **STOP**:

```
=== BASELINE TESTS ===
Tests run:    <count>
Passed:       <count>
Failed:       <count>
=== Proceed with implementation? ===
```

**STOP. Wait for approval.**

---

## STAGE 4 — IMPLEMENT FIX [STOP]

Only implement after explicit user approval from Stage 2 and Stage 3.

After implementing, print:

```
=== CHANGES MADE ===
File:     <path>
Method:   <method name>
Lines:    <before/after diff summary>
Reason:   <why this fixes the failure>
=== Run tests to verify? ===
```

**STOP.**

---

## STAGE 5 — POST-FIX TESTS [STOP]

Run the same tests as Stage 3 baseline and compare:

```bash
npx jest --testPathPattern="SmartBrowse" --verbose 2>&1 | tail -30
```

Print comparison and **STOP**:

```
=== POST-FIX TESTS ===
Before:  <X> passed, <Y> failed
After:   <X> passed, <Y> failed
Delta:   <improvement or regression>
=== Tests pass? Proceed to validation plan? ===
```

---

## STAGE 6 — FULL SCALE VALIDATION PLAN [STOP]

After a fix is implemented and unit tests pass, provide the Full Scale validation plan.
**Do NOT trigger any scale test automatically.**

```
=== FULL SCALE VALIDATION PLAN ===

Step 1 — Build & Deploy
  [ ] yarn build (or CI build)
  [ ] Deploy StaticContent build to QED environment
  [ ] Confirm build tag on: https://j1.next.qed.westlaw.com/StaticContent_<tag>/version.json

Step 2 — Run Scale Test (coordinate with scale test team)
  [ ] Feature flow: <WLDocumentCases or relevant flow>
  [ ] Same document URL: <from test parameters>
  [ ] Same query text: <from test parameters>
  [ ] Watch for: .co_smartBrowsePillText selector finding
  [ ] Watch for: DOMException: timed out in console

Step 3 — Collect Results
  [ ] Paste scale test output back here for re-analysis

Expected after fix:
  ✓ No THRESHOLD_EXCEEDED on "Verify Smart Browse result appears"
  ✓ No DOMException: timed out in DocumentTabView.bootstrap.js
  ✓ No TOC request Status code: -1 cascade
  ✓ Error rate < 1%

=== Confirm this plan and coordinate with your scale test team ===
```

**STOP. This is the final gate — do not proceed automatically.**

---

## Notes for all stages

- **Never auto-trigger Full Scale tests** — they require AWS infrastructure and team coordination
- **Always show the user what will run before running it**
- **Local mini-scale only** if user confirms a local server is running
- **IAC flags matter** — always check `IAC-SMART-BROWSE-*` flag state in the target env
- When user pastes error output → go directly to **Stage 1**
