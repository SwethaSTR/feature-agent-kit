---
name: scale-test
description: "Analyse TR Scale Test failures and run Mini Scale load tests for any HTTP service. Supports Full Scale (TR framework) failure analysis and Mini Scale (autocannon) load testing with terminal + browser results."
---

# Scale Test Skill

Two modes — pick the one that fits your situation:

| Mode                    | When to use                                               | What it does                                                         |
| ----------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| **Mini Scale**          | Validate a fix under load on your local or staging server | Runs autocannon load test → terminal results + HTML report in Chrome |
| **Full Scale analysis** | TR Full Scale test failed in QED / Prod                   | Investigates failure, traces root cause, recommends fix              |

**MANDATORY: Stop and ask user approval at EVERY gate marked [STOP]. Never proceed past a gate without explicit user approval.**

---

## MINI SCALE TEST — Quick load test for any developer

Use this when you want to verify that your feature/fix holds up under concurrent load.

### Stage M0 — CONFIGURE [STOP]

Ask the user ONE question at a time:

**Q1: What is your target URL?**

- Local dev server (e.g. `https://localhost:8443`)
- QED environment (e.g. `https://j1.next.qed.westlaw.com`)
- Custom URL

**Q2: Which endpoints should be tested?**

- List the URL paths (e.g. `/WestlawNext/js/Document/Widget/MyWidget.js`)
- Or: test all endpoints relevant to your feature
- For each: name, path, HTTP method, expected status code

**Q3: Load profile — use defaults or customise?**

- Defaults: 20 users, 30s per endpoint, p95 < 500ms, error rate < 1%
- Custom: specify concurrentUsers, durationSeconds, p95ThresholdMs

Print config summary and **STOP**:

```
=== MINI SCALE TEST CONFIG ===
Target:      <URL>
Users:       <concurrentUsers>
Duration:    <durationSeconds>s per endpoint
p95 gate:    < <p95ThresholdMs>ms
Error gate:  < 1%
Endpoints:
  1. <method> <path>  (<name>)
  2. ...
=== Proceed to run? ===
```

---

### Stage M1 — SETUP

1. Check `autocannon` is installed:

```bash
node -e "require('autocannon')" 2>&1 || npm install autocannon
```

2. Write the developer's values into `MiniScaleTest/load-test.config.js`:

```js
'use strict';
module.exports = {
    baseUrl: '<target URL>',
    concurrentUsers: <N>,
    durationSeconds: <N>,
    p95ThresholdMs: <N>,
    errorRateThresholdPct: 1,
    endpoints: [
        { name: '<name>', path: '<path>', method: 'GET', expectStatus: 200 },
        // ...
    ],
    globalHeaders: { 'Cache-Control': 'no-cache' },
    rejectUnauthorized: false,   // set true for real environments
    outputDir: './MiniScaleTest/results',
    openBrowser: true
};
```

3. Confirm the target server is running before proceeding.

---

### Stage M2 — RUN [STOP]

Run the test and capture all output:

```bash
node MiniScaleTest/load-test.js
```

The runner will:

- Show a **live progress bar** in the terminal for each endpoint
- Print **coloured per-endpoint results** (requests, latency, error rate, PASS/FAIL)
- Print a **summary table** at the end
- Save `MiniScaleTest/results/results.json`
- Generate `MiniScaleTest/results/report.html` and **auto-open it in the browser**

Print results and **STOP**:

```
=== MINI SCALE TEST RESULTS ===

Endpoint                                 p95     Err%   req/s  Result
─────────────────────────────────────────────────────────────────────
<endpoint name>                        <X>ms   <X>%    <X>   PASS/FAIL
...

Endpoints:   <X>/<total> passed
OVERALL:     PASS / FAIL

HTML report: MiniScaleTest/results/report.html (opened in browser)
JSON:        MiniScaleTest/results/results.json

=== Gates passed? Proceed? ===
```

---

### Stage M3 — INTERPRET

If PASS:

- All endpoints responded within the p95 threshold under the configured load
- Error rate was below the threshold
- Feature is safe to proceed to PR

If FAIL — for each failing endpoint, diagnose:

| Symptom          | Likely cause                                                    | Action                                                             |
| ---------------- | --------------------------------------------------------------- | ------------------------------------------------------------------ |
| p95 > threshold  | Slow server response, missing cache headers, unoptimised bundle | Profile the endpoint, check server logs                            |
| Error rate > 1%  | Server crash under load, TLS issue, connection refused          | Check server logs, increase concurrency headroom                   |
| ERROR in results | Server not running, wrong URL, TLS cert rejected                | Verify server is up, set `rejectUnauthorized: false` for localhost |

Print diagnosis and **STOP** with next steps.

---

## FULL SCALE ANALYSIS — Investigate TR Scale Test failures

Use this when TR Full Scale tests (QED / Prod) have failed and you need to find the root cause.

---

### Stage 0 — GATHER CONTEXT [STOP]

Ask the user ONE question at a time:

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

### Stage 1 — ANALYSE EXISTING FAILURE [STOP]

When the user provides error output, extract and analyse:

| Field                   | What to extract                             |
| ----------------------- | ------------------------------------------- |
| **Missing selector**    | CSS selector in `no such element` error     |
| **Failed step**         | Scale test step name                        |
| **Console errors**      | All `SEVERE` lines from JavaScript console  |
| **Framework exception** | Full exception message and type             |
| **Test parameters**     | Semicolon-separated params at end of output |
| **Source file**         | JS bundle URL where the error originates    |

**Correlate selector with source code:**

```bash
grep -r "<selector>" Products/WestlawNext/js Platform/js --include="*.js" -l 2>/dev/null
grep -r "<selector>" --include="*.scss" -l 2>/dev/null
git log --oneline -10 -- <relevant files>
```

**Root cause categories:**

| Category                 | Symptoms                                              |
| ------------------------ | ----------------------------------------------------- |
| Timing / race condition  | Element in DOM but hidden; body class not yet applied |
| Page reload too slow     | Spinner still showing; threshold exceeded             |
| JavaScript crash         | `Uncaught DOMException: timed out`; renderer timeout  |
| TOC request failure      | `Status code: -1`; TOC fetch aborted under load       |
| Body class not applied   | `co_smartBrowseEnabled` never added                   |
| Element selector changed | CSS class renamed or removed in a recent PR           |

Print analysis and **STOP**.

---

### Stage 2 — FIX RECOMMENDATION [STOP]

For each fix option show: file, change, why it fixes the issue, risk level.

```
=== FIX OPTIONS ===

Option A: <name>
  File:    <path>
  Change:  <description>
  Why:     <explanation>
  Risk:    Low / Medium / High

Recommended: Option <X> because <reason>

=== Which option? (A / B / Both / Neither) ===
```

**STOP. Wait for explicit user choice.**

---

### Stage 3 — PRE-FIX BASELINE [STOP]

```bash
npx jest --testPathPattern="<feature>" --verbose 2>&1 | tail -30
```

Print baseline and **STOP**.

---

### Stage 4 — IMPLEMENT FIX [STOP]

Only after explicit approval from Stage 2 and Stage 3.

Print diff summary and **STOP**.

---

### Stage 5 — POST-FIX TESTS [STOP]

Run the same tests as Stage 3 and compare before/after counts.

Print comparison and **STOP**.

---

### Stage 6 — FULL SCALE VALIDATION PLAN [STOP]

**Never auto-trigger Full Scale tests.**

```
=== FULL SCALE VALIDATION PLAN ===

Step 1 — Build & Deploy
  [ ] yarn build
  [ ] Deploy StaticContent build to QED
  [ ] Confirm build tag at: https://j1.next.qed.westlaw.com/StaticContent_<tag>/version.json

Step 2 — Run Scale Test (coordinate with scale test team)
  [ ] Feature flow: <flow name>
  [ ] Same document URL and query from test parameters
  [ ] Watch for: selector finding / DOMException in console

Step 3 — Collect Results
  [ ] Paste scale test output back here for re-analysis

=== Confirm this plan and coordinate with your scale test team ===
```

**STOP. Final gate — do not proceed automatically.**

---

## Notes

- **Never auto-trigger Full Scale tests** — they require AWS infrastructure and team coordination
- **Mini Scale only** runs against a server that is already running — check before running
- **IAC flags** — always check feature flag state (`IAC-*`) in the target environment
- **Localhost TLS** — always set `rejectUnauthorized: false` in config for `localhost:8443`
- **HTML report** is self-contained (no internet required) — safe to share with the team
