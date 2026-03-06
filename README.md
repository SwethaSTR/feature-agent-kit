# AI Development Agent Kit

An AI development agent powered by Claude Code that automates the full dev lifecycle: **Requirement → Code → Review → Security Scan → Test → PR**. Human-in-the-loop with approval stops at **every stage**.

## How It Works

```
You: /dev "Add a login endpoint with JWT authentication"

Agent runs 7 stages — stops at EVERY stage for your approval:

  Stage 0: CONTEXT GATHERING → Asks for target repo, docs, conventions, scale test, perf test, CI/CD
       ✋ STOP: "Is my understanding correct?"
  Stage 1: PLANNING         → Creates detailed implementation plan with 7-level testing strategy
       ✋ STOP: "Here's my plan, shall I proceed?"
  Stage 2: IMPLEMENT        → Writes production code + tests + documentation + CI/CD config
       ✋ STOP: "Here's what I built — review files before I continue?"
  Stage 3: SELF_REVIEW      → 3-pass review cycle with 10-category scorecard (must score >= 7/10)
       ✋ STOP: "Here's my scorecard — proceed to security scan?"
  Stage 4: SCAN             → Dual security scan: Snyk CLI (SAST + SCA) + TR MCP
       ✋ STOP: "Scan results — proceed to testing?"
  Stage 5: TEST             → 7 levels of testing + optional Mini Scale (JMeter/k6/Locust)
       ✋ STOP: "Test results — proceed to create PR?"
  Stage 6: PR_CREATE        → Branch, commit, push, PR + outcome report + metrics dashboard

You get: A GitHub PR with production-ready, scanned, tested code + full documentation.
         You approved every step along the way.
```

## Quick Setup (2 minutes)

```bash
git clone https://github.com/adityakarthikrTR/ai-dev-agent-kit.git
cd ai-dev-agent-kit
bash setup.sh
```

That's it. The script installs everything automatically.

## Manual Setup

If you prefer to set up manually:

1. Install Claude Code: `npm install -g @anthropic-ai/claude-code`
2. Install Python tools: `pip install black isort pytest pytest-cov`
3. Copy `claude-config/` contents to `~/.claude/`
4. Run `chmod +x ~/.claude/hooks/*.sh`
5. Authenticate: `gh auth login`

## What Gets Installed

```
~/.claude/
├── CLAUDE.md              ← Agent brain (pipeline rules + coding standards)
├── settings.json          ← Hooks + permissions
├── hooks/
│   ├── auto-format.sh     ← Auto-formats code after every edit
│   ├── security-gate.sh   ← Blocks commits until scan + tests pass
│   ├── detect-language.sh ← Detects project language
│   ├── scan-runner.sh     ← Runs Snyk security scan
│   ├── test-runner.sh     ← Runs tests (pytest/jest/mvn)
│   └── pr-creator.sh      ← Creates PRs with structured description
└── skills/
    ├── dev/SKILL.md        ← /dev — Full pipeline
    ├── bugfix/SKILL.md     ← /bugfix — Bug investigation & fix pipeline
    ├── review/SKILL.md     ← /review — Code review
    ├── scan/SKILL.md       ← /scan — Security scan
    ├── test/SKILL.md       ← /test — Run tests
    └── pr/SKILL.md         ← /pr — Create PR
```

---

## All Capabilities

### Slash Commands (6)

| # | Command | What it Does |
|---|---------|-------------|
| 1 | `/dev "requirement"` | Full pipeline: context → plan → code → review → scan → test → PR |
| 2 | `/bugfix "bug description"` | Bug fix pipeline: investigate → root cause → fix → regression test → PR |
| 3 | `/review` | Review staged changes with 10-category quality scorecard |
| 4 | `/scan` | Run dual security scan (Snyk + TR MCP) |
| 5 | `/test` | Auto-detect language, generate tests, run all test levels |
| 6 | `/pr "title"` | Create PR from current changes with structured description |

### Pipeline Stages (7)

| # | Stage | What Happens | Gate | Approval Stop |
|---|-------|-------------|------|---------------|
| 7 | **Context Engineering** (Stage 0) | Asks for target repo, docs, related repos, Jira tickets, team conventions, scale test readiness, Mini Scale Testing config, CI/CD platform. Scans full project structure, dependencies, architecture, git history | User approval required | Yes — confirm understanding |
| 8 | **Planning** (Stage 1) | Generates implementation plan: files to create/modify, dependencies, 7-level testing strategy, patterns to follow | User approval required | Yes — approve plan |
| 9 | **Implementation** (Stage 2) | Writes production-ready code with error handling, input validation, logging, type safety, resilience, timeouts, connection pooling | Files summary shown | Yes — review files |
| 10 | **3-Pass Self-Review** (Stage 3) | Pass 1: find improvements. Pass 2: apply fixes. Pass 3: re-score. 10-category scorecard (before/after) | Score >= 7/10 | Yes — review scorecard |
| 11 | **Dual Security Scanning** (Stage 4) | TR MCP Scanner + Snyk CLI (SAST + SCA). Auto-detects Snyk location | Zero critical/high | Yes — review scan results |
| 12 | **7-Level Testing** (Stage 5) | Unit, Integration, Functional, Edge/Security, Mini Scale (opt-in with user config), Regression, Data Validation | All tests pass, 80%+ coverage | Yes — review test results |
| 13 | **PR Creation** (Stage 6) | Branch, commit, push, create PR with quality checks, outcome report, metrics dashboard | Auto | Final output |

### Context Engineering (9 items gathered in Stage 0)

| # | Item | What it Collects |
|---|------|-----------------|
| 14 | **Target Repository** | Existing repo to clone, or new repo name + public/private. Always under `tr` org |
| 15 | **Documentation** | Wiki, Confluence, architecture diagrams, API specs, CONTRIBUTING guidelines |
| 16 | **Related Repos** | Other GitHub repos to study for patterns, shared libraries, monorepo packages |
| 17 | **Requirements Source** | Jira/ADO/Figma with full API integration (see below) |
| 18 | **Team Conventions** | Coding standards, PR review checklists, "always do" / "never do" rules |
| 19 | **Scale Test Readiness** | Opt-in: will this feature go through TR Scale Testing? Triggers Pass 4 analysis |
| 20 | **Mini Scale / Perf Testing** | Opt-in with user-configurable requirements: target URL, concurrent users, loops/duration, p95 threshold, endpoints, test data, tool preference (JMeter/k6/Locust/Autocannon) |
| 21 | **Existing Testing Strategy** | Auto-detects TestNG suites, Cypress, Playwright, Karate, Cucumber/BDD, pytest markers, Jest projects. Asks for team test commands, suites, and environment setup. Runs existing suites alongside agent tests |
| 22 | **CI/CD Platform** | Opt-in: Cumulus (TR standard), GitHub Actions, Jenkins, Azure DevOps, or GitLab CI. Generates config file (never triggers) |
| 23 | **Project Scan** | Full file tree, dependencies, architecture patterns, import graph, git history, CI/CD configs, existing test infrastructure |

### Code Quality Standards (enforced in every file)

| # | Standard | What it Enforces |
|---|---------|-----------------|
| 23 | **Error Handling** | Specific exceptions, meaningful error messages, proper HTTP status codes, no silent failures |
| 24 | **Input Validation** | Type/length/format/range checks at every boundary, sanitization, strict schemas |
| 25 | **Logging** | Structured logging (never print), appropriate levels, request context, no sensitive data |
| 26 | **Type Safety** | Python type hints, TypeScript strict mode, Java generics. No `any`, no raw types |
| 27 | **Resilience** | Timeouts on all external calls, retry with backoff, connection pooling, resource cleanup |
| 28 | **Configuration** | Environment variables or config files. No hardcoded credentials, URLs, or secrets |
| 29 | **API Design** | Consistent response format, pagination, CORS, idempotency, rate limiting (429 + Retry-After) |

### Testing (8 levels)

| # | Level | What it Tests | When it Runs |
|---|-------|--------------|-------------|
| 30 | **Unit** | Individual functions/methods in isolation | Always |
| 31 | **Integration** | Components working together (API + DB, services) | When multiple components interact |
| 32 | **Functional** | End-to-end user workflows matching the requirement | Always |
| 33 | **Edge & Security** | XSS, SQL injection, malformed input, oversized payloads | Always |
| 34 | **Mini Scale Testing** | Opt-in load test with user-configurable params. Supports JMeter, k6, Locust, Autocannon | Opt-in via Q8 in Stage 0 |
| 35 | **Regression** | All existing tests still pass after changes | When modifying existing codebases |
| 36 | **Data Validation** | Data integrity across input → storage → retrieval | When project involves data storage |
| 37 | **Project-Specific** | Runs team's existing test suites (TestNG, Cypress, Playwright, Karate, Cucumber, custom scripts). Existing suites run FIRST, then agent tests | When existing test suites detected or specified in Q6 |

### Scale Test Readiness Assessment (10 areas checked)

| # | Area | TR Failure Mode it Catches |
|---|------|--------------------------|
| 37 | **Connection Pooling** | HikariCP pool exhaustion (max 20, leak detection at 45s) |
| 38 | **Thread Safety** | Race conditions from N concurrent ScaleUser threads |
| 39 | **Session Isolation** | User A sees User B's data under load |
| 40 | **Concurrent Requests** | Service can't handle 50-200 simultaneous requests |
| 41 | **Timeouts** | Slow responses accumulate, hitting `num-errors-to-kill-user` threshold |
| 42 | **Graceful Error Responses** | Raw stack traces cause FRAMEWORK_ERROR in FluentWDBuilder validation |
| 43 | **Memory Under Load** | Unbounded collections cause OOM over 30-60 min sustained load |
| 44 | **Database Performance** | N+1 queries x 200 users = 2000 queries |
| 45 | **Logging Volume** | Debug logging in hot paths fills disk |
| 46 | **Rate Limiting** | No throttle = service overwhelmed |

### Self-Review Scorecard (10 categories)

| # | Category | What it Checks |
|---|----------|---------------|
| 47 | **Correctness** | Edge cases, off-by-one errors, logic gaps, requirement match |
| 48 | **Error Handling** | Silent failures, generic exceptions, missing error paths |
| 49 | **Input Validation** | Unvalidated inputs, missing checks, injection vectors |
| 50 | **Security** | Hardcoded secrets, SQL/XSS risks, auth bypass, data in logs |
| 51 | **Logging** | Print vs logger, wrong levels, missing context |
| 52 | **Resilience** | Missing timeouts, no retry, resource leaks |
| 53 | **Type Safety** | Missing hints, using `any`, nullable not handled |
| 54 | **Test Coverage** | Assertions correct, missing scenarios, realistic data |
| 55 | **Performance** | N+1 queries, unbounded lists, missing pagination |
| 56 | **Code Quality** | Duplicated code, dead code, poor naming, missing docstrings |

### Auto-Generated Documentation (4 types)

| # | Document | When Generated |
|---|----------|---------------|
| 57 | **README.md** | Always — overview, architecture, tech stack, getting started, API reference |
| 58 | **docs/API.md** | When project has API endpoints — every endpoint with request/response examples |
| 59 | **docs/DATA_MODELS.md** | When project has 3+ models — every field, type, constraint, relationship |
| 60 | **docs/ARCHITECTURE.md** | When project has 5+ files — module diagram, data flow, design decisions |

### CI/CD Pipeline Generation (5 platforms)

| # | Platform | Config Files Generated |
|---|----------|----------------------|
| 61 | **Cumulus (TR standard)** | `cumulus-pipelinespec.yaml`, `cumulus-deployspec.yaml`, `cumulus-bakespec.yaml` + optional Plexus Helm chart |
| 62 | **GitHub Actions** | `.github/workflows/ci.yml` |
| 63 | **Jenkins** | `Jenkinsfile` |
| 64 | **Azure DevOps** | `azure-pipelines.yml` |
| 65 | **GitLab CI** | `.gitlab-ci.yml` |

Config mirrors the agent's local pipeline: lint → scan → test → build. **Never triggers CI/CD** — only generates the file.

### Cumulus + Plexus Support (TR-specific)

| # | Component | What it Is |
|---|-----------|-----------|
| 66 | **Cumulus** | TR's AWS-native CI/CD platform. Generates CodePipeline spec files for automated deployment |
| 67 | **Plexus** | TR's Kubernetes runtime platform (EKS + Istio). Agent generates Helm chart starters for Plexus deployments |
| 68 | **Cumulus Deployers** | Supports: blue-green (ECS/Fargate), simple EKS (Plexus/Helm), EC2 AMI, static content (CloudFront) |
| 69 | **Cumulus Specs** | Pipeline spec (stages), deploy spec (per-env config), bake spec (Docker image build) |

### TR MCP Platform Integration (5 servers from `tr/aiplatform_mcp`)

| # | MCP Server | Tools Available | Used In |
|---|-----------|----------------|---------|
| 70 | **ADO MCP** | `get_work_item`, `search_work_items`, `get_sprint_work_items`, `search_wiki`, `add_work_item_comment`, `create_work_item`, `update_work_item`, `link_work_items`, `search_work_items_by_user`, `get_work_item_type_fields` | Stage 0 (requirements), Stage 6 (link PR to work item) |
| 71 | **SharePoint MCP** | `search_sharepoint`, `list_site_pages`, `read_site_page`, `read_drive_file`, `list_site_drives`, `list_site_lists` | Stage 0 (documentation) |
| 72 | **Teams MCP** | `search_chat_messages`, `get_channel_messages`, `get_chat_messages`, `list_joined_teams`, `list_team_channels`, `get_meeting_transcript` | Stage 0 (requirement discussions) |
| 73 | **ServiceNow MCP** | Incident details, change requests | /bugfix pipeline (incident context) |
| 74 | **TR Code Scan MCP** | `scan_project`, `scan_files`, `scan_code`, `remediate` | Stage 4 (security scanning) |

All hosted on TR Plexus: `https://aideployment-prod.plexus.gcs.int.thomsonreuters.com/207870/`

### External Source Integration (Figma + ADO + Jira)

| # | Source | How it Reads |
|---|--------|-------------|
| 75 | **Azure DevOps (ADO)** | TR ADO MCP Server (preferred) with REST API fallback. Fetches work item fields, acceptance criteria, comments, linked items, wiki pages |
| 76 | **Figma** | REST API (no TR MCP available): parses URLs, extracts design tokens (colors, typography, layout, components), exports PNG screenshots for multimodal analysis |
| 77 | **Teams** | TR Teams MCP Server: searches chat messages, reads channel discussions, fetches meeting transcripts for requirement context |
| 78 | **SharePoint** | TR SharePoint MCP Server: searches docs, reads site pages and drive files for specs and architecture diagrams |
| 79 | **Jira** | WebFetch-based: reads ticket page, extracts title, description, acceptance criteria, comments, linked issues |
| 80 | **ServiceNow** | TR ServiceNow MCP Server: fetches incident details for /bugfix pipeline |
| 81 | **ADO → Tests** | Acceptance criteria from ADO work items become test scenarios in Stage 5 |
| 82 | **Figma → Code** | Extracted design tokens drive CSS/component implementation. Screenshot provides visual reference |

**Authentication:**
- TR MCP servers: OAuth token from `https://aideployment-prod.plexus.gcs.int.thomsonreuters.com/207870/msal-auth/`
- ADO fallback: `ADO_PAT` env var or `az login`
- Figma: `FIGMA_TOKEN` env var (from Figma > Account Settings)

### Security Scanning (2 scanners)

| # | Scanner | What it Checks |
|---|---------|---------------|
| 65 | **TR MCP Scanner** | Thomson Reuters code quality and security rules |
| 66 | **Snyk CLI** | SAST (code vulnerabilities) + SCA (dependency vulnerabilities). Auto-detects CLI location |

Both must pass with zero critical/high issues. Agent auto-fixes and re-scans.

### Metrics & Reporting (4 outputs)

| # | Output | What it Contains |
|---|--------|-----------------|
| 67 | **Pipeline Outcome Report** | Stage-by-stage results: scores, test counts, coverage, security issues, files delivered |
| 68 | **Metrics JSON** | Machine-readable run history saved to `~/.claude/metrics/pipeline-runs.json` + repo-level copy |
| 69 | **HTML Dashboard** | 11-section dark-theme dashboard: KR1 tracker, performance panel with JMeter artifacts, trend charts, run history, quality gates |
| 70 | **KR1 Tracker** | Progress toward "25% of PRs fully autonomous by Q4 2026" with quarterly breakdown |

### Dashboard Sections (10)

| # | Section | What it Shows |
|---|---------|-------------|
| 71 | **KR1 Progress Bar** | AI PR % vs 25% target, quarterly breakdown, on-track/behind indicators |
| 72 | **Summary Cards** | 8 cards: AI PRs, review score, coverage, security issues, tests, p95, regressions, LOC |
| 73 | **Latest Run Details** | Full metrics for most recent run including all 7 test levels |
| 74 | **Run History Table** | All past runs: date, repo, requirement, status, scores, PR links |
| 75 | **Trend Charts** | AI PR %, review scores, coverage, tests, p95, security issues over time |
| 76 | **Quality Gate Summary** | Pass/fail rates for each gate (review, security, tests, coverage, perf) |
| 77 | **Test Level Breakdown** | Distribution of tests across all 7 levels per run and aggregate |
| 78 | **Performance Dashboard** | p95/p99/avg response times, throughput, error rates, gate pass/fail per metric |
| 79 | **JMeter Artifacts Panel** | Links to JMX test plan, testSuite.json, testdata.csv, results.jtl, HTML report |
| 80 | **Language Breakdown** | Runs by language (Python, JS/TS, Java) |
| 81 | **Documentation Stats** | Count of each doc type generated across all runs |

### Hook Scripts (6)

| # | Hook | Trigger | What it Does |
|---|------|---------|-------------|
| 82 | **auto-format.sh** | After every file edit | Detects language, runs formatter (black/prettier/google-java-format) |
| 83 | **security-gate.sh** | Before git commit | Blocks commit if scan + tests haven't passed |
| 84 | **detect-language.sh** | Utility | Returns project language: python/javascript/java |
| 85 | **scan-runner.sh** | Called by /scan | Runs Snyk CLI (auto-detected), parses results |
| 86 | **test-runner.sh** | Called by /test | Detects language, runs test framework |
| 87 | **pr-creator.sh** | Called by /pr | Branch → commit → push → `gh pr create` |

### Infrastructure & Operations (5)

| # | Capability | Details |
|---|-----------|---------|
| 88 | **Multi-Language Support** | Python (black, ruff, pytest), JS/TS (prettier, eslint, jest/vitest), Java (google-java-format, spotbugs, JUnit/TestNG) |
| 89 | **Auto-Retry** | Max 3 retries across all stages. Fixes failures and re-runs only the failed stage |
| 90 | **Repo Organization** | All repos created under `tr` org. Never invents repo names or assumes visibility |
| 91 | **Git Conventions** | Branch: `ai/<description>`, commit: `feat\|fix\|refactor:`, Co-Authored-By, never force push |

### Mini Scale Testing Artifacts (5 files generated)

| # | File | Purpose |
|---|------|---------|
| 92 | **TestPlan.jmx** | JMeter test plan with thread groups, HTTP samplers, assertions (user-configured params) |
| 93 | **testSuite.json** | TR-standard config: threads, loop count, host URL, service name |
| 94 | **testdata.csv** | Test data payloads (user-provided or auto-generated realistic data) |
| 95 | **results.jtl** | Raw JMeter results log for analysis |
| 96 | **report/** | Generated HTML report with p50/p90/p95/p99 response times |

Also supports non-JMeter tools when user selects in Q7g:
- **k6**: `tests/k6/load-test.js` + `summary.json`
- **Locust**: `tests/locust/locustfile.py` + `report.html`
- **Autocannon**: `tests/autocannon/load-test.js` + `results.json`

### Cobalt Platform Support (TR product platform)

| # | Capability | Details |
|---|-----------|---------|
| 97 | **Auto-Detection** | Detects Cobalt repos by name (`cobalt_*`), package refs (`@cobalt/`), or solution refs (`Cobalt.Website`, `Cobalt.Document`) |
| 98 | **3-Repo Setup** | Knows how to set up `cobalt_static-content` (frontend), `cobalt_website` (backend), `cobalt_document` (document module) |
| 99 | **Frontend Dev Server** | Starts static-content dev server on port 8443 with HTTPS, connects to product via routing page |
| 100 | **Backend IIS Setup** | Configures IIS for Website and Document modules using `SetupIIS.bat` |
| 101 | **Cobalt Testing** | Runs Jest/Karma (frontend), MSTest/VSTest (backend), Superbuild verification (cross-product) |
| 102 | **Cobalt Conventions** | Follows Cobalt branch naming (`feat/AB#<id>-desc`), commit format, PR template, Superbuild checks |
| 103 | **Agent Guidelines** | Reads `AGENTS.md` and `CLAUDE.md` from Cobalt repos for platform-specific AI agent rules |

---

**Total: 123 capabilities across 16 files.**

---

## Supported Languages

| Language | Formatter | Linter | Tests | Build |
|----------|-----------|--------|-------|-------|
| Python | black + isort | ruff | pytest | pip |
| JavaScript/TypeScript | prettier | eslint | jest/vitest | npm |
| Java | google-java-format | spotbugs | JUnit/TestNG | mvn |

## Prerequisites

| Tool | Required | How to Install |
|------|----------|---------------|
| Node.js 18+ | Yes | https://nodejs.org |
| Python 3.10+ | Yes | https://python.org |
| Git | Yes | https://git-scm.com |
| GitHub CLI | Yes | `npm install -g gh` or https://cli.github.com |
| Snyk CLI | Optional | `npm install -g snyk` |
| JMeter 5.5 | Optional | https://jmeter.apache.org (for Mini Scale Testing) |

## Demo

Tested end-to-end with a Case Law Browser API requirement:

- **16 files** generated (FastAPI + Pydantic)
- **12 REST endpoints** with full CRUD, search, and classification
- **64 tests** — all passing, 93% coverage
- **0 security issues**
- PR created automatically: [ai-test4 PR #1](https://github.com/adityakarthikrTR/ai-test4/pull/1)

## Team Onboarding

Share this repo with your team. Each person runs:

```bash
git clone https://github.com/adityakarthikrTR/ai-dev-agent-kit.git
cd ai-dev-agent-kit
bash setup.sh
gh auth login
```

Done. They can now use the agent in any repo.
