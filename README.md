# HAYAT — Personal Life Operating System

HAYAT is a **local-first desktop application** for Windows built with Electron, React, TypeScript, Tailwind CSS, SQLite, Drizzle ORM, Zod, Recharts, and the Model Context Protocol (MCP) TypeScript SDK.

All core user data is stored locally in SQLite on the user's machine with zero required cloud backend or network connectivity.

---

## Implemented Scope vs. SRS Baseline

Product requirements are specified in [docs/SRS.md](docs/SRS.md). Implementation status by module:

### Implemented & Verified Modules

- **App Shell, Localization & Foundation (P0)**:
  - Electron desktop window with strict security boundaries (`contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, CSP, origin-validated navigation, disabled remote debugging in packaged builds).
  - Preload `window.hayatApi` (`v1`) exposing only allowlisted typed IPC channels.
  - Local SQLite database (`better-sqlite3`, WAL mode, foreign keys) with 5 forward-only Drizzle migrations (`drizzle/0000_init.sql` through `0004_wellbeing_journal.sql`).
  - Settings (`light`, `dark`, `system` OS theme synchronization; **English LTR / Arabic RTL** language switching) and manual database backup, verification, and restore.
- **Core Life Domain (P1)**:
  - **Command Center**: High-level overview metrics and header quick-capture.
  - **My Life**: Life Areas (`life_areas`) and Life Visions (`life_visions`).
  - **Goals & Projects**: Goals, goal milestones, project links (`goal_projects`), and project milestones.
  - **Tasks & Smart Inbox**: Inbox capture, scheduling/prioritization, postponement tracking (`task_history`), circular-dependency validation (`task_dependencies`), tags, and delay/overdue detection.
- **Execution & Planning Engine (P2)**:
  - **Planner**: Weekday availability rules, fixed calendar events, daily plans, time blocks, overlap/conflict detection, workload overload warnings, and proposed schedule changes with approval.
  - **Focus & Execution**: Focus session timer (`start`, `pause`, `resume`, `complete`, `cancel`), interruption logging, and automatic task `actual_minutes` rollups.
  - **Habits & Routines**: Habit recurrence, daily completion logs, streak calculations, and ordered routines.
- **Analytics & Insights (P3)**:
  - Real SQLite-backed charts (Recharts) and monthly summary filtered by date range and Life Area: planned vs. actual hours, life-area attention share, overdue statistics, habit consistency, screen time trends, and explicit `dataQuality.isSufficient` notices.
- **AI Life Assistant & MCP Integration (P4)**:
  - In-process `HayatMcpHost` (`@modelcontextprotocol/server` + `@modelcontextprotocol/client` over `InMemoryTransport`) exposing 19 Zod-validated tools routed strictly through application services.
  - Offline rule-based `local_assistant` active by default, plus opt-in `openai_compatible` external provider configuration (`HTTPS` or localhost) with API keys encrypted via OS `safeStorage`.
  - Mandatory user approval for every AI write proposal (`approve` / `reject`) recorded in persistent `audit_logs`.
- **Digital Wellbeing**:
  - App categorization (`productive`, `neutral`, `distracting`), manual screen time logging, CSV/JSON import with explicit `source` (`manual`/`imported`/`integration`) and `measurementKind` (`recorded`/`estimated`) separation, daily usage limits, gradual reduction plans, distraction trigger logging, and phone-free session timer.
- **Journal & Reflection**:
  - Daily journal entries with mood (`energized`/`calm`/`neutral`/`stressed`/`tired`) and energy check-ins (`1–5`), daily reflection notes, gratitude journal, personal notes & ideas (pinnable and linkable to Life Areas), and Weekly/Monthly/Quarterly/Annual reviews including data-backed draft generation.
- **Built-in User Guide (`How to Use HAYAT` / `إزاي تستخدم التطبيق`)**:
  - Interactive bilingual (English & Arabic) walkthrough covering every section and direct navigation shortcuts.

### Out-of-Scope Platform Integrations (`docs/SRS.md` §3.2)

- Native automatic Android app blocking / mobile background Screen Time collection requires a separate mobile companion integration; HAYAT supports manual entries, CSV/JSON imports, and phone-free sessions on Windows desktop.

---

## Technology Stack

| Layer           | Technology                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------- |
| Desktop Runtime | Electron `45.8.2`                                                                            |
| Packaging       | Electron Builder `26.18.0` (Windows NSIS `x64`)                                              |
| Bundler         | `electron-vite` `6.0.0`, Vite `7.3.8`                                                        |
| Language        | TypeScript `5.9.3` (strict)                                                                  |
| UI              | React `19.3.1`, Tailwind CSS `4.3.5`, Radix UI primitives, `lucide-react`, Recharts `3.11.3` |
| Client State    | Zustand `5.1.1` (UI/session orchestration only)                                              |
| Database        | SQLite via `better-sqlite3` `13.2.0` + Drizzle ORM `0.45.4`                                  |
| Validation      | Zod `4.6.7`                                                                                  |
| AI / Tools      | `@modelcontextprotocol/client` & `@modelcontextprotocol/server` `2.6.0`                      |
| Testing         | Vitest `5.1.2` + Testing Library, Playwright `1.66.1`                                        |

---

## Prerequisites

- **OS**: Windows 10 / Windows 11 (`x64`)
- **Node.js**: `>= 22.x` (required by `better-sqlite3` / Electron toolchain)
- **Package Manager**: `npm`

> **PowerShell Note**: On Windows systems where PowerShell execution policy blocks `npm.ps1`, invoke `npm.cmd` and `npx.cmd`.

---

## Installation & Running

Install dependencies:

```powershell
npm.cmd install
```

Run in development mode:

```powershell
npm.cmd run dev
```

Build main, preload, and renderer bundles (`out/`):

```powershell
npm.cmd run build
```

Optional environment override for isolated data testing:

- Set `HAYAT_USER_DATA_DIR=<directory>` to store `hayat.db` in a custom directory instead of Electron's default `%APPDATA%\HAYAT` path.

---

## Testing & Quality Checks

Run static checks and automated suites:

```powershell
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run test:e2e
```

Sub-suites and utilities:

- Unit tests: `npm.cmd run test:unit`
- Integration tests: `npm.cmd run test:integration`
- Single test file: `npx.cmd vitest run tests/unit/security.test.ts`
- Auto-format codebase: `npm.cmd run format`
- Regenerate Drizzle migrations after schema changes: `npm.cmd run db:generate`

---

## Building the Windows Installer

Build and package the Windows NSIS installer (`x64`):

```powershell
npm.cmd run dist:win
```

Generated artifacts (gitignored under `release/`):

- Installer executable: `release/HAYAT-Setup-0.1.0.exe`
- Unpacked desktop application: `release/win-unpacked/HAYAT.exe`

---

## Local Data Storage, Backup & Security

- **Database location**: Stored in Electron `userData` (`hayat.db`), outside the installation directory so data survives reinstalls or upgrades.
- **Migrations**: Applied automatically on main-process startup via `resolveMigrationsFolder`.
- **Backups**: Create, validate, and restore full SQLite snapshots directly from **Settings → Database Backup & Restore**.
- **Privacy & AI Safety**:
  - Core features work 100% offline with zero telemetry.
  - External AI providers are disabled by default and require explicit opt-in configuration.
  - API keys are encrypted via Electron `safeStorage` in the main process and never sent to the renderer.
  - Every AI state modification is staged for explicit user confirmation and recorded in `audit_logs`.

---

## Documentation Index

- [docs/SRS.md](docs/SRS.md) — Software Requirements Specification
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Architecture, Layering, Database Schema, Security & MCP Design
- [docs/DEVELOPMENT_AND_TESTING_REPORT.md](docs/DEVELOPMENT_AND_TESTING_REPORT.md) — Phased Development Plan, Engineering Log, and Test/Installer Verification
- [AGENTS.md](AGENTS.md) — Repository Engineering Instructions
