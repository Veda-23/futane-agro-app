---
description: Default Antigravity workflow rules for Futane Agro ERP (Browser Control, 8 GB RAM-safe /swarm, Remote Agents, Automations, and Cloud Tools).
trigger: always_on
---

# Antigravity Workflow Defaults — Futane Agro ERP

> **Scope:** Automatically loaded in every chat inside `D:\futane-agro-app`.
> Always combine these workflow defaults with `AGENTS.md` and `.agents/rules/MASTER_PERFORMANCE_RULES.md`.

---

## 1. Browser Control (Automatic UI & Localhost Verification)
- After any frontend UI, CSS, routing, or template change, **verify live in the browser** using the `browser` subagent (and Chrome DevTools plugin skills when debugging) against `http://localhost:4300` (started via `D:\futane-agro-app\start-light.bat`).
- Check for: zero JS runtime errors, zero HTTP `4xx/5xx` API failures, no horizontal overflow, and clean visual layout before marking UI work complete.

## 2. Parallel Subagents & `/swarm` (8 GB RAM Safe Mode)
- For multi-screen fixes (such as batches from `docs/ui-audit/complete-ui-issue-register.md`) or cross-cutting frontend + backend tasks, split independent read/edit tasks across parallel subagents (or `/swarm` when invoked).
- **8 GB RAM Rule:** Never run parallel `ng build` or `mvn` compiles across multiple workers at the same time. Run edits in parallel, then run **one** sequential verification build (`$env:NODE_OPTIONS="--max-old-space-size=1536"; npm --prefix frontend run build` and `mvn -f backend/pom.xml test-compile`).

## 3. Remote Agents (Offloading Heavy Work)
- When a task requires heavy full-suite Playwright runs, large multi-module refactors, or long-running builds that would slow down this 8 GB laptop, recommend or run it via **Remote Agents** (Google Cloud VM) after pushing the branch to Git.

## 4. Scheduled Automations
- Keep recurring checks (daily build/health checks, periodic UI-audit passes) non-destructive and lightweight (`--max-old-space-size=1536` for Node, `-Xmx512m` for Maven).

## 5. Cloud Tools, Git & Plugins
- Use Git, terminal, `Context7` docs lookup (`context7_context7`), `Chrome DevTools`, and any connected MCP/Marketplace plugins directly rather than manual workarounds.
- Never modify GST calculations, invoice numbering, financial ledger totals, or database entity relationships without explicit user approval.
