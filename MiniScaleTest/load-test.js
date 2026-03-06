"use strict";

/**
 * Mini Scale Test Runner
 *
 * Generic load test runner for any HTTP service.
 * Reads config from load-test.config.js — edit that file to point at your server.
 *
 * Usage:
 *   node MiniScaleTest/load-test.js
 *   node MiniScaleTest/load-test.js --config ./my-custom-config.js
 *
 * Output:
 *   - Terminal  : live progress bars + coloured summary table
 *   - Browser   : MiniScaleTest/results/report.html (self-contained, no internet needed)
 *   - JSON      : MiniScaleTest/results/results.json
 */

const autocannon = require("autocannon");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// ── Load config ────────────────────────────────────────────────────────────────
const configArg = process.argv.indexOf("--config");
const configPath =
  configArg !== -1
    ? path.resolve(process.argv[configArg + 1])
    : path.join(__dirname, "load-test.config.js");

if (!fs.existsSync(configPath)) {
  console.error(`\x1b[31mConfig not found: ${configPath}\x1b[0m`);
  console.error("Create a load-test.config.js or pass --config <path>");
  process.exit(1);
}

const config = require(configPath);

const {
  baseUrl,
  concurrentUsers = 20,
  durationSeconds = 30,
  p95ThresholdMs = 500,
  errorRateThresholdPct = 1,
  endpoints = [],
  globalHeaders = {},
  rejectUnauthorized = false,
  outputDir = "./MiniScaleTest/results",
  openBrowser = true,
} = config;

if (!endpoints.length) {
  console.error(
    "\x1b[31mNo endpoints defined in config. Add at least one endpoint.\x1b[0m",
  );
  process.exit(1);
}

// ── Helpers ────────────────────────────────────────────────────────────────────
const c = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
};

function fmt(ms) {
  return ms != null ? `${ms}ms` : "N/A";
}

function pass(ok) {
  return ok ? `${c.green}PASS${c.reset}` : `${c.red}FAIL${c.reset}`;
}

// ── Run one endpoint ───────────────────────────────────────────────────────────
function runEndpoint(endpoint) {
  return new Promise((resolve) => {
    const merged = Object.assign({}, globalHeaders, endpoint.headers || {});

    const opts = {
      url: baseUrl + endpoint.path,
      connections: concurrentUsers,
      duration: durationSeconds,
      method: endpoint.method || "GET",
      headers: merged,
      rejectUnauthorized,
    };

    if (endpoint.body) opts.body = endpoint.body;

    const instance = autocannon(opts, (err, result) => {
      if (err) {
        resolve({ endpoint, error: err.message });
      } else {
        resolve({ endpoint, result });
      }
    });

    autocannon.track(instance, { renderProgressBar: true });
  });
}

// ── Parse latency from autocannon result ──────────────────────────────────────
function parseLatency(lat) {
  return {
    avg: lat.average != null ? lat.average : lat.mean != null ? lat.mean : null,
    p50:
      lat["50"] != null
        ? lat["50"]
        : lat.p50 != null
          ? lat.p50
          : lat.median != null
            ? lat.median
            : null,
    p90: lat["90"] != null ? lat["90"] : lat.p90 != null ? lat.p90 : null,
    p95: lat["95"] != null ? lat["95"] : lat.p95 != null ? lat.p95 : null,
    p99: lat["99"] != null ? lat["99"] : lat.p99 != null ? lat.p99 : null,
    max: lat.max != null ? lat.max : null,
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  const startTime = Date.now();

  console.log(
    "\n" +
      c.cyan +
      "╔══════════════════════════════════════════════════════════════╗" +
      c.reset,
  );
  console.log(
    c.cyan +
      "║              MINI SCALE TEST — Load Runner                   ║" +
      c.reset,
  );
  console.log(
    c.cyan +
      "╚══════════════════════════════════════════════════════════════╝" +
      c.reset +
      "\n",
  );
  console.log(c.bold + "Target:" + c.reset + "          " + baseUrl);
  console.log(
    c.bold + "Concurrency:" + c.reset + "     " + concurrentUsers + " users",
  );
  console.log(
    c.bold +
      "Duration:" +
      c.reset +
      "        " +
      durationSeconds +
      "s per endpoint",
  );
  console.log(
    c.bold + "p95 gate:" + c.reset + "        < " + p95ThresholdMs + "ms",
  );
  console.log(
    c.bold + "Error gate:" + c.reset + "      < " + errorRateThresholdPct + "%",
  );
  console.log(c.bold + "Endpoints:" + c.reset + "       " + endpoints.length);
  endpoints.forEach(function (e, i) {
    console.log(
      "  " +
        c.dim +
        (i + 1) +
        ". " +
        (e.method || "GET") +
        " " +
        e.path +
        c.reset,
    );
  });
  console.log("\n" + "─".repeat(66) + "\n");

  const allResults = [];
  let overallPass = true;

  for (const endpoint of endpoints) {
    console.log(
      c.yellow +
        "► " +
        endpoint.name +
        c.reset +
        "  " +
        c.dim +
        (endpoint.method || "GET") +
        " " +
        endpoint.path +
        c.reset,
    );

    const { result, error } = await runEndpoint(endpoint);

    if (error) {
      console.log("  " + c.red + "ERROR: " + error + c.reset + "\n");
      allResults.push({ endpoint, error, passed: false });
      overallPass = false;
      continue;
    }

    const totalReqs = result.requests.total;
    const errors =
      (result.errors || 0) + (result.timeouts || 0) + (result.non2xx || 0);
    const errorRate = totalReqs > 0 ? (errors / totalReqs) * 100 : 0;
    const throughput = Math.round(result.requests.average || 0);
    const lat = parseLatency(result.latency);

    // Use p99 as conservative p95 proxy when p95 not directly available
    const gateLatency =
      lat.p95 != null
        ? lat.p95
        : lat.p99 != null
          ? lat.p99
          : lat.max != null
            ? lat.max
            : Infinity;

    const p95Ok = gateLatency <= p95ThresholdMs;
    const errOk = errorRate <= errorRateThresholdPct;
    const endpointPass = p95Ok && errOk;
    if (!endpointPass) overallPass = false;

    const r = {
      endpoint,
      totalReqs,
      errors,
      errorRate: parseFloat(errorRate.toFixed(2)),
      throughput,
      lat,
      gateLatency,
      p95Ok,
      errOk,
      passed: endpointPass,
    };
    allResults.push(r);

    console.log(
      "\n  Requests:    " +
        totalReqs.toLocaleString() +
        " total  |  Throughput: " +
        throughput +
        " req/s",
    );
    console.log(
      "  Errors:      " +
        errors +
        " (" +
        errorRate.toFixed(2) +
        "%)  →  " +
        pass(errOk) +
        " (gate < " +
        errorRateThresholdPct +
        "%)",
    );
    console.log(
      "  Latency:     avg " +
        fmt(lat.avg) +
        "  p50 " +
        fmt(lat.p50) +
        "  p90 " +
        fmt(lat.p90) +
        "  p95 " +
        fmt(lat.p95 != null ? lat.p95 : lat.p99) +
        "  p99 " +
        fmt(lat.p99),
    );
    console.log(
      "  p95 gate:    " +
        fmt(gateLatency) +
        " vs " +
        p95ThresholdMs +
        "ms  →  " +
        pass(p95Ok),
    );
    console.log("  Result:      " + pass(endpointPass) + "\n");
    console.log("─".repeat(66) + "\n");
  }

  const durationMs = Date.now() - startTime;

  // ── Terminal summary ───────────────────────────────────────────────────
  console.log(
    c.cyan +
      "╔══════════════════════════════════════════════════════════════╗" +
      c.reset,
  );
  console.log(
    c.cyan +
      "║                     RESULTS SUMMARY                         ║" +
      c.reset,
  );
  console.log(
    c.cyan +
      "╚══════════════════════════════════════════════════════════════╝" +
      c.reset +
      "\n",
  );

  const nameW = 42;
  console.log(
    "Endpoint".padEnd(nameW) +
      " " +
      "p95".padStart(7) +
      "  " +
      "Err%".padStart(5) +
      "  " +
      "req/s".padStart(6) +
      "  Result",
  );
  console.log("─".repeat(72));

  for (const r of allResults) {
    if (r.error) {
      console.log(
        r.endpoint.name.slice(0, nameW).padEnd(nameW) +
          " " +
          "ERROR".padStart(7) +
          "  " +
          "N/A".padStart(5) +
          "  " +
          "N/A".padStart(6) +
          "  " +
          c.red +
          "FAIL" +
          c.reset,
      );
    } else {
      console.log(
        r.endpoint.name.slice(0, nameW).padEnd(nameW) +
          " " +
          fmt(r.gateLatency).padStart(7) +
          "  " +
          (r.errorRate + "%").padStart(5) +
          "  " +
          String(r.throughput).padStart(6) +
          "  " +
          pass(r.passed),
      );
    }
  }

  console.log("─".repeat(72));
  const passCount = allResults.filter(function (r) {
    return r.passed;
  }).length;
  console.log(
    "\n" +
      c.bold +
      "Endpoints:" +
      c.reset +
      "   " +
      passCount +
      "/" +
      allResults.length +
      " passed",
  );
  console.log(
    c.bold +
      "Duration:" +
      c.reset +
      "    " +
      (durationMs / 1000).toFixed(1) +
      "s total",
  );
  console.log(
    c.bold +
      "OVERALL:" +
      c.reset +
      "     " +
      pass(overallPass) +
      " " +
      (overallPass
        ? "— All gates cleared ✓"
        : "— Performance issues detected") +
      "\n",
  );

  // ── Save JSON ──────────────────────────────────────────────────────────
  fs.mkdirSync(path.resolve(outputDir), { recursive: true });
  const jsonPath = path.resolve(outputDir, "results.json");
  const output = {
    timestamp: new Date().toISOString(),
    overallPass,
    config: {
      baseUrl,
      concurrentUsers,
      durationSeconds,
      p95ThresholdMs,
      errorRateThresholdPct,
    },
    durationMs,
    results: allResults.map(function (r) {
      return r.error
        ? {
            endpoint: r.endpoint.name,
            path: r.endpoint.path,
            method: r.endpoint.method || "GET",
            error: r.error,
            passed: false,
          }
        : {
            endpoint: r.endpoint.name,
            path: r.endpoint.path,
            method: r.endpoint.method || "GET",
            totalRequests: r.totalReqs,
            errors: r.errors,
            errorRate: r.errorRate,
            throughputRps: r.throughput,
            latency: r.lat,
            gateLatencyMs: r.gateLatency,
            passed: r.passed,
          };
    }),
  };
  fs.writeFileSync(jsonPath, JSON.stringify(output, null, 2));
  console.log("JSON results → " + jsonPath);

  // ── Generate HTML report ───────────────────────────────────────────────
  const htmlPath = path.resolve(outputDir, "report.html");
  fs.writeFileSync(htmlPath, generateHtml(output));
  console.log("HTML report  → " + htmlPath);

  // ── Open in browser ────────────────────────────────────────────────────
  if (openBrowser) {
    try {
      const cmd =
        process.platform === "win32"
          ? 'start "" "' + htmlPath + '"'
          : process.platform === "darwin"
            ? 'open "' + htmlPath + '"'
            : 'xdg-open "' + htmlPath + '"';
      execSync(cmd);
      console.log("Report opened in browser.\n");
    } catch (_) {
      console.log("Open manually: " + htmlPath + "\n");
    }
  }

  process.exit(overallPass ? 0 : 1);
}

// ── HTML report generator ─────────────────────────────────────────────────────
function generateHtml(data) {
  const cfg = data.config;
  const results = data.results;
  const overallPass = data.overallPass;
  const timestamp = data.timestamp;
  const durationMs = data.durationMs;

  const statusColor = overallPass ? "#22c55e" : "#ef4444";
  const statusText = overallPass ? "PASS" : "FAIL";

  const maxP95 = Math.max.apply(
    null,
    results
      .filter(function (r) {
        return !r.error;
      })
      .map(function (r) {
        return r.gateLatencyMs || 0;
      })
      .concat([1]),
  );
  const maxRps = Math.max.apply(
    null,
    results
      .filter(function (r) {
        return !r.error;
      })
      .map(function (r) {
        return r.throughputRps || 0;
      })
      .concat([1]),
  );

  function bar(value, max, color) {
    const pct = Math.min(100, Math.round((value / max) * 100));
    return (
      '<div style="background:#1e293b;border-radius:4px;height:10px;width:100%;margin-top:4px"><div style="background:' +
      color +
      ";height:10px;border-radius:4px;width:" +
      pct +
      '%"></div></div>'
    );
  }

  const rows = results
    .map(function (r) {
      if (r.error) {
        return (
          "<tr><td>" +
          r.endpoint +
          "</td><td><code>" +
          r.method +
          " " +
          r.path +
          '</code></td><td colspan="6" style="color:#ef4444">ERROR: ' +
          r.error +
          '</td><td><span class="badge fail">FAIL</span></td></tr>'
        );
      }
      const lat = r.latency || {};
      const p95display =
        r.gateLatencyMs != null ? r.gateLatencyMs + "ms" : "N/A";
      const p95color = r.passed ? "#22c55e" : "#ef4444";
      return (
        "<tr>" +
        "<td>" +
        r.endpoint +
        "</td>" +
        "<td><code>" +
        r.method +
        " " +
        r.path +
        "</code></td>" +
        "<td>" +
        (r.totalRequests != null ? r.totalRequests.toLocaleString() : "N/A") +
        "</td>" +
        "<td>" +
        (r.throughputRps != null ? r.throughputRps : "N/A") +
        "</td>" +
        "<td>" +
        (lat.avg != null ? lat.avg + "ms" : "N/A") +
        "</td>" +
        "<td>" +
        (lat.p50 != null ? lat.p50 + "ms" : "N/A") +
        "</td>" +
        "<td>" +
        (lat.p90 != null ? lat.p90 + "ms" : "N/A") +
        "</td>" +
        '<td style="color:' +
        p95color +
        ';font-weight:600">' +
        p95display +
        "</td>" +
        "<td>" +
        (r.errorRate != null ? r.errorRate + "%" : "N/A") +
        "</td>" +
        '<td><span class="badge ' +
        (r.passed ? "pass" : "fail") +
        '">' +
        (r.passed ? "PASS" : "FAIL") +
        "</span></td>" +
        "</tr>"
      );
    })
    .join("");

  const bars = results
    .filter(function (r) {
      return !r.error;
    })
    .map(function (r) {
      const p95color =
        r.gateLatencyMs <= cfg.p95ThresholdMs ? "#22c55e" : "#ef4444";
      return (
        '<div class="bar-item">' +
        '<div class="bar-label">' +
        r.endpoint +
        "</div>" +
        '<div style="display:flex;align-items:center;gap:8px"><div style="flex:1">' +
        bar(r.gateLatencyMs, Math.max(maxP95, cfg.p95ThresholdMs), p95color) +
        '</div><span style="color:' +
        p95color +
        ';font-size:12px;width:50px;text-align:right">' +
        r.gateLatencyMs +
        "ms</span></div>" +
        '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><div style="flex:1">' +
        bar(r.throughputRps, maxRps, "#60a5fa") +
        '</div><span style="color:#60a5fa;font-size:12px;width:70px;text-align:right">' +
        r.throughputRps +
        " req/s</span></div>" +
        "</div>"
      );
    })
    .join("");

  return (
    '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Mini Scale Test Report</title>\n<style>\n*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}\nbody{background:#0f172a;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:14px;line-height:1.6}\n.container{max-width:1200px;margin:0 auto;padding:24px}\nh1{font-size:22px;font-weight:700;color:#f8fafc}\nh2{font-size:15px;font-weight:600;color:#94a3b8;text-transform:uppercase;letter-spacing:.05em;margin-bottom:14px}\n.header{display:flex;align-items:center;justify-content:space-between;margin-bottom:28px;padding-bottom:16px;border-bottom:1px solid #1e293b}\n.header-meta{color:#64748b;font-size:13px}\n.verdict{padding:6px 18px;border-radius:20px;font-weight:700;font-size:15px;background:' +
    statusColor +
    "22;color:" +
    statusColor +
    ";border:1px solid " +
    statusColor +
    '44}\n.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:28px}\n.card{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:16px}\n.card-label{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.06em}\n.card-value{font-size:22px;font-weight:700;color:#f1f5f9;margin-top:4px}\n.card-sub{font-size:11px;color:#475569;margin-top:2px}\n.section{background:#1e293b;border:1px solid #334155;border-radius:10px;padding:20px;margin-bottom:20px}\ntable{width:100%;border-collapse:collapse;font-size:13px}\nth{text-align:left;color:#64748b;font-weight:600;padding:8px 10px;border-bottom:1px solid #334155;font-size:11px;text-transform:uppercase;letter-spacing:.05em}\ntd{padding:10px;border-bottom:1px solid #1e293b;vertical-align:middle}\ntr:last-child td{border-bottom:none}\ntr:hover td{background:#0f172a33}\ncode{font-family:Consolas,"SF Mono",monospace;font-size:12px;color:#93c5fd}\n.badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:11px;font-weight:700}\n.badge.pass{background:#22c55e22;color:#22c55e;border:1px solid #22c55e44}\n.badge.fail{background:#ef444422;color:#ef4444;border:1px solid #ef444444}\n.bar-item{margin-bottom:16px}\n.bar-label{font-size:12px;color:#94a3b8;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n</style>\n</head>\n<body>\n<div class="container">\n\n<div class="header">\n  <div>\n    <h1>Mini Scale Test Report</h1>\n    <div class="header-meta">' +
    new Date(timestamp).toLocaleString() +
    "  ·  " +
    (durationMs / 1000).toFixed(1) +
    "s total  ·  " +
    results.length +
    " endpoint" +
    (results.length !== 1 ? "s" : "") +
    '</div>\n  </div>\n  <span class="verdict">' +
    statusText +
    '</span>\n</div>\n\n<div class="cards">\n  <div class="card"><div class="card-label">Target</div><div class="card-value" style="font-size:13px;margin-top:6px;word-break:break-all">' +
    cfg.baseUrl +
    '</div></div>\n  <div class="card"><div class="card-label">Concurrent Users</div><div class="card-value">' +
    cfg.concurrentUsers +
    '</div><div class="card-sub">per endpoint</div></div>\n  <div class="card"><div class="card-label">Duration</div><div class="card-value">' +
    cfg.durationSeconds +
    's</div><div class="card-sub">per endpoint</div></div>\n  <div class="card"><div class="card-label">p95 Gate</div><div class="card-value">' +
    cfg.p95ThresholdMs +
    'ms</div><div class="card-sub">threshold</div></div>\n  <div class="card"><div class="card-label">Error Gate</div><div class="card-value">' +
    cfg.errorRateThresholdPct +
    '%</div><div class="card-sub">max error rate</div></div>\n  <div class="card"><div class="card-label">Endpoints</div><div class="card-value" style="color:' +
    statusColor +
    '">' +
    results.filter(function (r) {
      return r.passed;
    }).length +
    "/" +
    results.length +
    '</div><div class="card-sub">passed</div></div>\n</div>\n\n<div class="section">\n  <h2>Results by Endpoint</h2>\n  <div style="overflow-x:auto">\n  <table>\n    <thead><tr><th>Name</th><th>Endpoint</th><th>Requests</th><th>req/s</th><th>avg</th><th>p50</th><th>p90</th><th>p95</th><th>Errors</th><th>Result</th></tr></thead>\n    <tbody>' +
    rows +
    '</tbody>\n  </table>\n  </div>\n</div>\n\n<div class="section">\n  <h2>p95 Latency &amp; Throughput</h2>\n  <div style="margin-bottom:8px;font-size:12px;color:#64748b"><span style="color:#22c55e">■</span> p95 latency (green = under gate, red = over)&nbsp;&nbsp;<span style="color:#60a5fa">■</span> throughput (req/s)</div>\n  ' +
    bars +
    "\n</div>\n\n</div>\n</body>\n</html>"
  );
}

main().catch(function (err) {
  console.error("\x1b[31mFatal error: " + err.message + "\x1b[0m");
  process.exit(1);
});
