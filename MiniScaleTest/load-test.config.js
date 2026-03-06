"use strict";

/**
 * Mini Scale Test — Developer Configuration
 *
 * Edit this file to configure your load test.
 * Then run:  node MiniScaleTest/load-test.js
 *
 * Results appear in:
 *   - Terminal  (live progress + coloured summary)
 *   - Browser   (MiniScaleTest/results/report.html — auto-opens in Chrome)
 *   - JSON      (MiniScaleTest/results/results.json)
 */

module.exports = {
  // ── Target ─────────────────────────────────────────────────────────────
  // Base URL of the server under test.
  // Examples:
  //   Local dev server : 'https://localhost:8443'
  //   QED environment  : 'https://j1.next.qed.westlaw.com'
  //   Staging          : 'https://staging.example.com'
  baseUrl: "https://localhost:8443",

  // ── Load Profile ───────────────────────────────────────────────────────
  concurrentUsers: 20, // Number of simultaneous connections
  durationSeconds: 30, // How long to hammer each endpoint (seconds)

  // ── Pass / Fail Gates ──────────────────────────────────────────────────
  p95ThresholdMs: 500, // p95 latency must be below this
  errorRateThresholdPct: 1, // Error rate must be below this %

  // ── Endpoints ──────────────────────────────────────────────────────────
  // Add one entry per URL path you want to load-test.
  // Each endpoint is tested independently (sequentially).
  //
  // Fields:
  //   name          Display label shown in terminal and HTML report
  //   path          URL path appended to baseUrl
  //   method        HTTP verb: 'GET' | 'POST' | 'PUT' | 'DELETE'
  //   expectStatus  Expected HTTP status code (used for error accounting)
  //   body          (optional) Request body string for POST/PUT
  //   headers       (optional) Per-endpoint headers merged with globalHeaders
  endpoints: [
    {
      name: "Health Check",
      path: "/health",
      method: "GET",
      expectStatus: 200,
    },
    // ── Add your endpoints below ────────────────────────────────────
    // {
    //     name: 'Search Results Page',
    //     path: '/search?q=contract+law',
    //     method: 'GET',
    //     expectStatus: 200
    // },
    // {
    //     name: 'Document Load',
    //     path: '/document/123456',
    //     method: 'GET',
    //     expectStatus: 200
    // },
    // {
    //     name: 'API — Create Case',
    //     path: '/api/v1/cases',
    //     method: 'POST',
    //     expectStatus: 201,
    //     body: JSON.stringify({ title: 'Test Case', jurisdiction: 'US' }),
    //     headers: { 'Content-Type': 'application/json' }
    // }
  ],

  // ── Global Headers ─────────────────────────────────────────────────────
  // Sent with every request (merged with per-endpoint headers).
  globalHeaders: {
    Accept: "text/html,application/json,*/*",
    "Cache-Control": "no-cache",
  },

  // ── TLS ────────────────────────────────────────────────────────────────
  // Set to false when testing localhost with a self-signed certificate.
  // Set to true for any real environment.
  rejectUnauthorized: false,

  // ── Output ─────────────────────────────────────────────────────────────
  // Directory where results.json and report.html are written.
  outputDir: "./MiniScaleTest/results",

  // Auto-open the HTML report in the default browser after the test.
  openBrowser: true,
};
