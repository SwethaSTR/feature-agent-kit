# Mini Scale Test

Generic HTTP load test runner for any service or dev server.
Works out of the box for Cobalt (`localhost:8443`), QED, or any staging URL.

Results appear in **two places simultaneously**:

- Your **terminal** — live progress bars + coloured summary table
- **Chrome / browser** — rich HTML report that auto-opens when the test finishes

---

## Prerequisites

```bash
# From the repo root — install autocannon (only needed once)
npm install
```

Node.js 18+ required.

---

## Quick Start

**Step 1 — Edit the config**

Open [load-test.config.js](./load-test.config.js) and set your target URL and endpoints:

```js
module.exports = {
  baseUrl: "https://localhost:8443", // ← change to your server
  concurrentUsers: 20,
  durationSeconds: 30,
  p95ThresholdMs: 500,
  errorRateThresholdPct: 1,
  endpoints: [
    {
      name: "My Page",
      path: "/my/page",
      method: "GET",
      expectStatus: 200,
    },
  ],
};
```

**Step 2 — Run the test**

```bash
# From the repo root
node MiniScaleTest/load-test.js
```

**Step 3 — View results**

- Terminal output appears immediately as each endpoint is tested
- The HTML report opens in your browser automatically when all tests finish
- JSON results are saved to `MiniScaleTest/results/results.json`

---

## Config Reference

| Option                  | Type    | Default                   | Description                                   |
| ----------------------- | ------- | ------------------------- | --------------------------------------------- |
| `baseUrl`               | string  | —                         | Base URL of the server under test             |
| `concurrentUsers`       | number  | `20`                      | Simultaneous connections per endpoint         |
| `durationSeconds`       | number  | `30`                      | How long to run each endpoint                 |
| `p95ThresholdMs`        | number  | `500`                     | p95 latency gate in milliseconds              |
| `errorRateThresholdPct` | number  | `1`                       | Max acceptable error rate %                   |
| `endpoints`             | array   | —                         | List of endpoints to test (see below)         |
| `globalHeaders`         | object  | `{}`                      | Headers sent with every request               |
| `rejectUnauthorized`    | boolean | `false`                   | Set `false` for self-signed certs (localhost) |
| `outputDir`             | string  | `./MiniScaleTest/results` | Where to save results.json and report.html    |
| `openBrowser`           | boolean | `true`                    | Auto-open HTML report in browser              |

### Endpoint fields

| Field          | Required | Description                                       |
| -------------- | -------- | ------------------------------------------------- |
| `name`         | ✓        | Display label in terminal and report              |
| `path`         | ✓        | URL path (appended to `baseUrl`)                  |
| `method`       | —        | HTTP verb, default `GET`                          |
| `expectStatus` | —        | Expected status code (used for error counting)    |
| `body`         | —        | Request body string (for POST/PUT)                |
| `headers`      | —        | Per-endpoint headers, merged with `globalHeaders` |

---

## Custom config file

You can maintain separate configs for different environments:

```bash
# Test against QED
node MiniScaleTest/load-test.js --config ./configs/qed.config.js

# Test against local dev server
node MiniScaleTest/load-test.js --config ./configs/local.config.js
```

---

## Terminal output

```
╔══════════════════════════════════════════════════════════════╗
║              MINI SCALE TEST — Load Runner                   ║
╚══════════════════════════════════════════════════════════════╝

Target:          https://localhost:8443
Concurrency:     20 users
Duration:        30s per endpoint
p95 gate:        < 500ms
Error gate:      < 1%

► Health Check  GET /health
  Requests:    36,420 total  |  Throughput: 1,214 req/s
  Errors:      0 (0.00%)  →  PASS (gate < 1%)
  Latency:     avg 16ms  p50 14ms  p90 28ms  p95 34ms  p99 51ms
  p95 gate:    34ms vs 500ms  →  PASS
  Result:      PASS

──────────────────────────────────────────────────────────────

╔══════════════════════════════════════════════════════════════╗
║                     RESULTS SUMMARY                          ║
╚══════════════════════════════════════════════════════════════╝

Endpoint                                           p95   Err%   req/s  Result
────────────────────────────────────────────────────────────────────────
Health Check                                      34ms  0.00%   1214  PASS

Endpoints:   1/1 passed
Duration:    32.1s total
OVERALL:     PASS — All gates cleared ✓

HTML report  → MiniScaleTest/results/report.html
```

---

## HTML report

The report is a **self-contained HTML file** — no internet connection required. It shows:

- Overall PASS / FAIL verdict
- Config summary cards (target, concurrency, duration, gates)
- Per-endpoint results table: requests, req/s, avg, p50, p90, p95, error rate
- p95 latency bar chart (green = under gate, red = over gate)
- Throughput bar chart

Open it any time after a run:

```
MiniScaleTest/results/report.html
```

---

## Pass / Fail gates

A test **fails** if either gate is breached on any endpoint:

| Gate        | Default | Override in config      |
| ----------- | ------- | ----------------------- |
| p95 latency | < 500ms | `p95ThresholdMs`        |
| Error rate  | < 1%    | `errorRateThresholdPct` |

The process exits with code `0` (pass) or `1` (fail), making it CI-friendly.

---

## Using the `/scale-test` skill

When working with Claude Code, the `/scale-test` skill includes a **Mini Scale Test** stage that uses this runner. Claude will:

1. Ask you which endpoints to test and at what load
2. Generate or update `load-test.config.js` for your feature
3. Run `node MiniScaleTest/load-test.js`
4. Report terminal results and open the HTML report
5. Flag any endpoints that breach the p95 or error gates

See `claude-config/skills/scale-test/SKILL.md` for the full skill documentation.

---

## Examples

### Test a Cobalt dev server

```js
// load-test.config.js
module.exports = {
  baseUrl: "https://localhost:8443",
  concurrentUsers: 20,
  durationSeconds: 30,
  endpoints: [
    {
      name: "SmartBrowse Widget",
      path: "/WestlawNext/js/Document/Widget/SmartBrowseToggleButtonWidget.js",
      method: "GET",
      expectStatus: 200,
    },
    {
      name: "IndigoToc",
      path: "/WestlawNext/js/Indigo/Document/Widget/IndigoToc/IndigoToc.js",
      method: "GET",
      expectStatus: 200,
    },
  ],
  rejectUnauthorized: false,
};
```

### Test a REST API with POST body

```js
module.exports = {
  baseUrl: "https://staging-api.example.com",
  concurrentUsers: 50,
  durationSeconds: 60,
  p95ThresholdMs: 200,
  endpoints: [
    {
      name: "GET Cases",
      path: "/api/v1/cases",
      method: "GET",
      expectStatus: 200,
    },
    {
      name: "POST Case",
      path: "/api/v1/cases",
      method: "POST",
      expectStatus: 201,
      body: JSON.stringify({ title: "Test Case", jurisdiction: "US" }),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer <token>",
      },
    },
  ],
  rejectUnauthorized: true,
};
```
