# HAYAT — Your Personal Life Operating System

**HAYAT** is a **local-first, privacy-focused personal life operating system for Windows**, crafted with a warm editorial workspace aesthetic and built on Electron, React, TypeScript, Tailwind CSS, SQLite, Drizzle ORM, Zod, Recharts, and the Model Context Protocol (MCP) TypeScript SDK.

All core data resides strictly on your machine in a local SQLite database—requiring **no cloud account, no internet connection, and zero telemetry**.

---

## Core Highlights

- **100% Local-First & Private**: Powered by local SQLite (`better-sqlite3` in WAL mode with foreign keys enabled) and 5 forward-only Drizzle migrations. Your data survives updates and reinstalls outside the app installation directory.
- **Warm Editorial Minimalism**: Designed as a calm personal workspace (`#F7F5F0` warm paper canvas, `#FFFFFF` elevated surfaces, `#292923` charcoal ink, `#9B8B78` taupe accent, `#A6B5A0` sage green, `#D7B9AE` soft rose) rather than a noisy corporate dashboard.
- **Full Bilingual Support (English LTR & Arabic RTL)**: Switch seamlessly between **English (`LTR`)** and **Arabic (`RTL`)** across every view, chart, dialog, form, notification, and built-in guide—persisted locally.
- **Theme Synchronization**: Supports **Light**, **Dark**, and **System** (automatically follows Windows OS light/dark theme changes in real time).
- **Offline Tactile Audio Feedback**: Subtle paper-click interactions and a motivating ascending chime upon completing tasks, generated offline via Web Audio and toggleable anytime from the header or Settings.
- **Audited AI & In-Process MCP Integration**: Runs a local offline assistant by default (`local_assistant`) and hosts 19 Zod-validated MCP tools inside the Electron main process. Every AI write action requires explicit user approval and is recorded in `audit_logs`.

---

## How to Use HAYAT (Complete User Guide)

### Recommended Daily & Weekly Workflow Loop

HAYAT works best as a continuous, calm personal cycle:

1. **Capture**: Drop incoming thoughts, tasks, and ideas immediately into **Smart Inbox** using the top-bar Quick Capture input.
2. **Organize**: Assign priorities, Life Areas, Projects, due dates, and time estimates in **Tasks & Smart Inbox**.
3. **Plan**: Shape your day or week in **Planner** around your real availability rules and fixed calendar events.
4. **Execute**: Start a live timer in **Focus & Execution** so real work hours feed directly into tasks and analytics.
5. **Check In**: Log daily **Habits & Routines**, **Digital Wellbeing** screen time/phone-free sessions, and **Journal & Reflection** entries.
6. **Review & Refine**: Inspect trends in **Analytics & Insights**, generate periodic reviews, consult the **AI Life Assistant**, and create verified `.db` backups in **Settings**.

---

### Module-by-Module Guide

#### 1. Command Center (Home Workspace)

Your daily starting point, structured for clarity rather than clutter:

- **Header Controls**: Global task search, **Quick Capture** directly to Smart Inbox, audio mute/unmute toggle, instant **English / عربي** switch, and workspace refresh.
- **Workspace Sections**: Personalized greeting & date, Today's Main Focus, daily timeline, top priorities & overdue alerts, active goal progress, today's habit check-in strip, weekly summary, Life Areas overview, and a subtle data-backed AI insight.

#### 2. My Life (`Life Areas & Visions`)

Define the enduring pillars that give structure to your goals and habits:

- Create **Life Areas** (e.g., Career, Health, Learning, Family, Finance) with an **Importance Weight (`1–5`)** used by Analytics to measure life balance.
- Write **Life Visions** tied to your long-term direction.
- Archive paused areas anytime without losing historical tasks, goals, or analytics data.

#### 3. Goals & Projects (`Outcomes & Milestones`)

Turn long-term intentions into measurable progress:

- **Goals**: Link a goal to a Life Area, choose its time horizon (`short`, `medium`, `long`, `quarterly`, `annual`), and set a target date. Add **Goal Milestones**—checking them off updates goal progress automatically. Goals past their target date or behind schedule are transparently flagged as **Delayed**.
- **Projects**: Switch to the Projects tab to create structured projects, link each project to one or more goals, and track **Project Milestones** alongside linked tasks.

#### 4. Tasks & Smart Inbox (`Capture, Prioritize & Recover`)

Manage actionable work with full accountability:

- **Triage**: View `Inbox`, `Pending`, `Today`, `Overdue`, `Completed`, or `All` tasks and filter via header search.
- **Attributes**: Set priority (`urgent`, `high`, `medium`, `low`), estimated minutes, due dates, Life Area, Project, and **Tags**.
- **Dependencies**: Link prerequisite tasks; HAYAT enforces validation that blocks circular dependency loops.
- **Honest Postponement**: Use **Postpone** with a reason instead of silently overwriting deadlines—HAYAT preserves the original due date and builds a clear `task_history` audit trail.

#### 5. Daily & Weekly Planner (`Time Blocking & Conflict Detection`)

Build realistic schedules grounded in your actual capacity:

- **Weekly Availability Rules**: Set your genuine available start/end hours per weekday.
- **Fixed Calendar Events**: Add non-negotiable appointments, classes, or meetings.
- **Time Blocks**: Schedule blocks manually (linked to tasks) or click **Generate Schedule Proposal** to let the deterministic planner slot tasks into free windows without overlaps.
- **Safety Checks**: Overlaps trigger conflict errors, exceeding daily capacity raises an **Overload** alert, and generated proposals are never saved until you explicitly approve them.

#### 6. Habits & Routines (`Consistency & Streaks`)

Build sustainable daily rhythms:

- Create **Habits** with `daily`, `weekdays`, `weekends`, or custom day schedules plus target values/units.
- Log completions daily; HAYAT computes **Current Streak**, **Best Streak**, and **Completion Rate** honestly without erasing past history when you miss a day.
- Group ordered habits into **Morning**, **Evening**, or **Custom Routines** to execute sequences together.

#### 7. Focus & Execution (`Live Timer & Actual Minutes`)

Track deep work accurately without guesswork:

- Start a **Focus Session** optionally linked to a specific task and planned duration.
- **Pause**, **Resume**, **Log Interruption** (with reason), **Complete**, or **Cancel** anytime.
- Completing a session automatically rolls actual elapsed minutes into the linked task's `actual_minutes` and updates Analytics.

#### 8. Digital Wellbeing (`Screen Time, Limits & Phone-Free`)

Manage digital attention transparently on desktop:

- **App Categories**: Classify apps as `productive`, `neutral`, or `distracting`.
- **Manual Logging & CSV/JSON Import**: Log screen time manually (`recorded` vs. `estimated`) or import CSV/JSON exports (explicitly tagged `imported`).
- **Targets & Plans**: Set **Daily Usage Limits** and multi-week **Gradual Reduction Plans** to track progress against baselines.
- **Distractions & Phone-Free Focus**: Run intentional **Phone-Free Sessions** and log **Distraction Triggers** to uncover patterns.
- _Scope transparency_: HAYAT does not fake OS-level Android app blocking on Windows desktop; mobile data relies on manual logging, CSV/JSON imports, or a future companion app.

#### 9. Journal & Reflection (`Mood, Gratitude, Notes & Reviews`)

Close the loop between productivity and self-awareness:

- **Daily Journal**: Write dated entries with **Mood** (`energized`, `calm`, `neutral`, `stressed`, `tired`), **Energy (`1–5`)**, and daily reflection notes.
- **Gratitude & Personal Notes**: Capture daily gratitude entries and pinnable **Personal Notes & Ideas** linked to Life Areas.
- **Periodic Reviews**: Author **Weekly**, **Monthly**, **Quarterly**, or **Annual** reviews—or click **Generate Review Draft** to synthesize a transparent summary directly from your stored tasks, focus hours, habits, and screen time.

#### 10. Analytics & Insights (`Verified Local Telemetry`)

Inspect real output across any date window (`Last 7d`, `Last 30d`, or custom range) and optional Life Area filter:

- **Data Sufficiency Notice**: Explicitly warns when recorded history is still too sparse for strong trends.
- **Visual Charts (Recharts)**: Planned vs. actual focus hours, daily habit consistency & completed tasks, time & attention distribution across Life Areas, **Monthly Growth Report**, overdue breakdown by priority, and Screen Time trends.

#### 11. AI Life Assistant & MCP (`Privacy-First Automation`)

Ask questions and stage actions over your real HAYAT data:

- **Offline Local Assistant (Default)**: Works offline (`local_assistant`) using authorized read tools to answer questions about unfinished goals, attention balance, weekly planning, and task creation—keeping Verified Facts visibly separated from Assumptions & Notes.
- **Mandatory Write Approval**: Any proposed mutation (`create_task`, `create_habit`, `generate_plan`, etc.) appears as an **Action Proposal** card requiring **Approve & Execute** or **Reject**. All outcomes are stored in **AI & MCP Audit Log**.
- **Optional External Provider**: Opt in to an `openai_compatible` endpoint (`HTTPS` or `localhost`) with explicit data-sharing consent; API keys are encrypted locally using Electron `safeStorage` and never exposed to the UI.

#### 12. How to Use HAYAT (`Built-in Guide`) & Settings

- **In-App Guide**: Searchable 12-module interactive reference inside the app with one-click shortcuts to any section.
- **Settings & Data**: Switch **Theme** (`light` / `dark` / `system`), switch **Language** (`English LTR` / `العربية RTL`), toggle **Interaction Sounds**, and run **Database Backup & Restore** (every restore validates schema integrity and automatically creates a safety backup before replacing `hayat.db`).

---

## Architecture & Security

HAYAT enforces a strict one-way dependency flow:

```text
Renderer (React UI + Zustand)
  └─▶ Preload (window.hayatApi v1 allowlist via contextBridge)
        └─▶ Main IPC Handlers (Zod input/output validation + error mapping)
              └─▶ Application Services & MCP Tools (business rules + transactions)
                    └─▶ Repositories (Drizzle ORM typed queries)
                          └─▶ Local SQLite (better-sqlite3, WAL, foreign keys)
```

Security & data-integrity guarantees:

- `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, strict Content Security Policy, and navigation/window-open allowlists.
- Remote debugging flags (`--remote-debugging-port`) are blocked in packaged production builds.
- Zero raw SQL in services, IPC handlers, or renderer; zero direct database/Node access from the UI.
- AI tools strictly call application services through `HayatMcpHost` (`@modelcontextprotocol/server` + `@modelcontextprotocol/client` over `InMemoryTransport`).

---

## Technology Stack

| Layer          | Technology                                                      | Version             |
| -------------- | --------------------------------------------------------------- | ------------------- |
| Desktop Shell  | Electron                                                        | `45.8.2`            |
| Packaging      | Electron Builder (Windows NSIS `x64`)                           | `26.18.0`           |
| Bundler        | `electron-vite` / Vite                                          | `6.0.0` / `7.3.8`   |
| Language       | TypeScript (strict)                                             | `5.9.3`             |
| UI & Styling   | React, Tailwind CSS, Radix UI, Lucide Icons                     | `19.3.1` / `4.3.5`  |
| Charts         | Recharts                                                        | `3.11.3`            |
| Client State   | Zustand (UI state only)                                         | `5.1.1`             |
| Database & ORM | `better-sqlite3` + Drizzle ORM / Drizzle Kit                    | `13.2.0` / `0.45.4` |
| Validation     | Zod                                                             | `4.6.7`             |
| AI / MCP       | `@modelcontextprotocol/client` & `@modelcontextprotocol/server` | `2.6.0`             |
| Testing        | Vitest, Testing Library, Playwright                             | `5.1.2` / `1.66.1`  |

---

## Installation & Usage

### For End Users (Windows 10 / 11 `x64`)

1. Run **`HAYAT-Setup-0.1.0.exe`** (from `release/`) and complete the installation wizard, or run the unpacked **`HAYAT.exe`** directly from `release/win-unpacked/`.
2. Your personal database (`hayat.db`) is created automatically inside your Windows user data folder (`%APPDATA%\hayat\hayat.db`) outside the install folder, preserving your data across upgrades.
3. _(Optional)_ Set `HAYAT_USER_DATA_DIR=<custom-folder>` before launch to isolate data in a custom directory.

### For Developers

**Prerequisites:** Windows 10/11 (`x64`), Node.js `>= 22.x`, and `npm`. _(On Windows PowerShell where script execution policies restrict `npm.ps1`, use `npm.cmd` and `npx.cmd`.)_

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Start development mode (hot-reloading Electron + Vite)
npm.cmd run dev

# 3. Build production bundles (out/)
npm.cmd run build

# 4. Build Windows NSIS installer & unpacked app (release/)
npm.cmd run dist:win
```

Generated build outputs (gitignored under `release/`):

- Installer executable: `release/HAYAT-Setup-0.1.0.exe`
- Unpacked executable: `release/win-unpacked/HAYAT.exe`

---

## Testing & Quality Verification

```powershell
# Formatting, TypeScript typecheck, and ESLint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run lint

# Full Vitest suite (unit, SQLite integration, and renderer UI tests)
npm.cmd run test

# Sub-suites & focused runs
npm.cmd run test:unit
npm.cmd run test:integration
npx.cmd vitest run tests/unit/security.test.ts

# End-to-end Electron verification (builds app + runs Playwright)
npm.cmd run test:e2e

# Auto-format codebase & regenerate Drizzle migrations
npm.cmd run format
npm.cmd run db:generate
```

---

## Project Documentation

- [docs/SRS.md](docs/SRS.md) — Complete Software Requirements Specification (`v1.0`)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Architecture, Layering, Database Schema, Security & MCP Design
- [docs/DEVELOPMENT_AND_TESTING_REPORT.md](docs/DEVELOPMENT_AND_TESTING_REPORT.md) — Development Log & Verification Summary
- [AGENTS.md](AGENTS.md) — Repository Engineering Rules & Commands
