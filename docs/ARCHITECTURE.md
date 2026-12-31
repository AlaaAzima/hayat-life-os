# HAYAT Architecture & Database Documentation

## 1. Architectural Overview

HAYAT uses a **local-first Modular Monolith** inside an Electron desktop shell with strict one-way dependency boundaries:

```mermaid
flowchart TD
    R["Renderer Process (src/renderer)<br/>React 19, Tailwind CSS, Recharts, Zustand"]
    P["Preload Bridge (src/preload/api.ts)<br/>contextBridge window.hayatApi (Allowlisted IPC)"]
    IPC["Main IPC Dispatch (src/main/ipc/register.ts)<br/>Zod Input Validation & Origin Check"]
    SVC["Application Services (src/main/services, src/main/backup)<br/>Domain Rules, Transactions, Orchestration"]
    MCP["In-Process MCP Host (src/main/mcp/hayat-mcp-server.ts)<br/>McpServer + Client over InMemoryTransport (19 Tools)"]
    REPO["Repositories (src/main/repositories, src/main/backup)<br/>Typed Drizzle ORM Queries"]
    DB["Local SQLite (src/main/db, src/main/schema)<br/>better-sqlite3 (WAL + Foreign Keys) in userData/hayat.db"]

    R -->|"Typed IPC Calls"| P
    P -->|"ipcRenderer.invoke"| IPC
    IPC -->|"Validated Payloads"| SVC
    SVC <-->|"Local Assistant / External Provider + Tool Calls"| MCP
    MCP -->|"Delegates Strictly to Services"| SVC
    SVC -->|"Persistence Operations"| REPO
    REPO -->|"Drizzle SQL"| DB
```

### Hard Architectural Rules

1. **Renderer** (`src/renderer`): Never touches SQLite, Node built-ins, `ipcRenderer`, or AI secrets. Uses Zustand (`src/renderer/src/hooks/useHayatStore.ts`) solely for UI/view state synchronized with main-process data.
2. **Preload** (`src/preload/api.ts`, `src/preload/index.ts`): Exposes a frozen `window.hayatApi` (`v1`) backed by an allowlist of `IPC_CHANNELS`.
3. **IPC Handlers** (`src/main/ipc/register.ts`): Thin boundary that verifies the sender frame origin, parses inputs using Zod contracts (`src/shared/ipc/contracts/**`), delegates to application services, and maps failures via `mapUnknownError` (`src/main/db/errors.ts`) without leaking raw stack traces or host paths.
4. **Application Services** (`src/main/services/**`, `src/main/backup/backup.service.ts`): Sole location of domain logic, conflict detection, dependency cycle checks, rollups, analytics calculations, and AI orchestration.
5. **Repositories** (`src/main/repositories/**`, `src/main/backup/backup.repository.ts`): Persistence mapping only via Drizzle ORM; no business rules or multi-domain orchestration.
6. **Database** (`src/main/db/**`, `src/main/schema/**`): Owned exclusively by the Electron main process.

---

## 2. Repository Module Layout

- `src/shared/ipc/`: Shared IPC channel names (`channels.ts`), root contracts (`contracts.ts`), structured error codes (`errors.ts`), and domain Zod contracts under `contracts/{life,goals,projects,tasks,planner,focus,habits,analytics,ai}.ts`.
- `src/shared/security/csp.ts`: Content Security Policy builder shared between runtime enforcement and tests.
- `src/preload/`: Narrow `contextBridge` API definition (`api.ts`, `index.ts`).
- `src/main/`:
  - `index.ts`, `window.ts`: Electron lifecycle, single-instance lock, packaged remote-debugging block, window creation, and CSP headers.
  - `db/`: SQLite connection (`connection.ts`), migration resolver & runner (`migrate.ts`), structured error mapping (`errors.ts`).
  - `schema/`: Modular Drizzle schemas (`foundation.ts`, `life.ts`, `goals.ts`, `projects.ts`, `tasks.ts`, `planning.ts`, `focus.ts`, `habits.ts`, `ai.ts`, `wellbeing.ts`, `journal.ts`).
  - `repositories/`: Table repositories matching each domain module plus `system-status.repository.ts` and `settings.repository.ts`.
  - `services/`: `app-status`, `settings`, `life`, `goals`, `projects`, `tasks`, `overview`, `planner`, `focus`, `habits`, `wellbeing`, `journal`, `analytics`, `ai`, and `date-utils`.
  - `backup/`: SQLite online backup, schema/migration compatibility verification, and restore service.
  - `mcp/hayat-mcp-server.ts`: In-process MCP server and client host.
  - `security/`: Renderer navigation & external-URL allowlist (`navigation.ts`), IPC sender check (`ipc.ts`), OS `safeStorage` credential wrapper (`secrets.ts`).
- `src/renderer/src/`:
  - `App.tsx`, `styles.css`, `lib/{ipc,i18n,utils}.ts`, `hooks/useHayatStore.ts`
  - `components/layout/AppShell.tsx` and `components/ui/*`
  - `views/`: `CommandCenterView`, `MyLifeView`, `GoalsProjectsView`, `PlannerView`, `TasksInboxView`, `HabitsView`, `FocusView`, `WellbeingView`, `JournalView`, `AnalyticsView`, `AiAssistantView`, `HowToUseView`, `SettingsView`.

---

## 3. Database Schema & Migrations

Migrations live in `drizzle/` and are forward-only SQL files executed on startup before IPC registration (`resolveMigrationsFolder` searches `resources/drizzle` when packaged, `app.getAppPath()/drizzle`, and relative workspace `../../drizzle`).

```mermaid
erDiagram
    life_areas ||--o{ life_visions : guides
    life_areas ||--o{ goals : categorizes
    goals ||--o{ goal_milestones : tracks
    goals ||--o{ goal_projects : links
    projects ||--o{ goal_projects : supports
    projects ||--o{ project_milestones : tracks
    projects ||--o{ tasks : contains
    tasks ||--o{ task_dependencies : depends_on
    tasks ||--o{ task_history : records
    tasks ||--o{ task_tag_links : tagged_with
    task_tags ||--o{ task_tag_links : labels
    daily_plans ||--o{ time_blocks : organizes
    tasks ||--o{ time_blocks : scheduled_in
    tasks ||--o{ focus_sessions : measured_by
    focus_sessions ||--o{ focus_interruptions : logs
    habits ||--o{ habit_logs : records
    routines ||--o{ routine_items : sequences
    ai_conversations ||--o{ ai_messages : stores
    ai_conversations ||--o{ ai_actions : proposes
    ai_actions ||--o{ audit_logs : audits
```

### Implemented Migrations & Tables (39 Application Tables + `__drizzle_migrations`)

| Migration | Tables Created | Purpose |
| --- | --- | --- |
| `0000_init.sql` | `app_meta`, `app_settings` | Schema metadata and persisted theme/language/app preferences |
| `0001_p1_core_domain.sql` | `life_areas`, `life_visions`, `goals`, `goal_milestones`, `projects`, `goal_projects`, `project_milestones`, `tasks`, `task_dependencies`, `task_history`, `task_tags`, `task_tag_links` | Core Life OS hierarchy, postponement tracking, and DAG task dependencies |
| `0002_p2_planner_focus_habits.sql` | `availability_rules`, `calendar_events`, `daily_plans`, `time_blocks`, `focus_sessions`, `focus_interruptions`, `habits`, `habit_logs`, `routines`, `routine_items` | Weekly planning, time-block conflict checks, focus telemetry, habits, and routines |
| `0003_p4_ai_mcp.sql` | `ai_provider_configs`, `ai_conversations`, `ai_messages`, `ai_actions`, `audit_logs` | Provider configuration metadata (no plaintext keys), AI chat threads, staged tool approvals, and audit trail |
| `0004_wellbeing_journal.sql` | `app_categories`, `screen_time_logs`, `distraction_logs`, `phone_free_sessions`, `usage_limits`, `reduction_plans`, `journal_entries`, `gratitude_entries`, `reflection_reviews`, `personal_notes` | Digital wellbeing telemetry, targets, distraction triggers, phone-free sessions, journal entries, gratitude, reviews, and notes |

Database integrity invariants:
- `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL` enforced on every `DatabaseHandle`.
- Multi-write operations (e.g., backup restore metadata checks, task postponements, milestone rollups, AI approval execution + audit logging) run atomically via SQLite transactions.

---

## 4. Security Architecture

- **Process Isolation**: `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`, `sandbox: true` configured in `createMainWindow`.
- **Navigation & Window Control**: `isTrustedRendererUrl` validates `file://` URLs strictly against the resolved production `rendererFilePath` (normalized path check) and validates development URLs by parsed `.origin` equality against `ELECTRON_RENDERER_URL`. Arbitrary navigation and popup windows are denied.
- **Packaged Hardening**: Packaged builds (`app.isPackaged === true`) exit immediately if `--remote-debugging-port` is present and keep DevTools disabled.
- **Secret Storage**: External AI API keys are stored encrypted via Electron `safeStorage` (`ElectronSecretStore`) in `ai_provider_configs.encrypted_api_key` and never returned to the renderer. Only safe flags (`hasApiKey`, masked/mode metadata) cross IPC.

---

## 5. AI & Model Context Protocol (MCP) Design

```mermaid
sequenceDiagram
    participant U as User (AiAssistantView)
    participant AI as AiService (Main)
    participant MCP as HayatMcpHost (MCP Client/Server)
    participant SVC as Domain Services

    U->>AI: Send prompt (IPC ai:sendMessage)
    AI->>MCP: Read context tools (e.g., get_life_overview, get_tasks)
    MCP->>SVC: Invoke service query methods
    SVC-->>MCP: Real SQLite data
    AI->>AI: Stage write proposal in ai_actions (status = pending_approval)
    AI-->>U: Return response + approval card
    U->>AI: Click Approve & Execute (IPC ai:resolveAction)
    AI->>MCP: Call write tool (e.g., create_task)
    MCP->>SVC: Execute validated service mutation
    SVC-->>MCP: Committed entity
    AI->>AI: Mark ai_actions executed & write audit_logs entry
    AI-->>U: Return updated thread, action status & audit log
```

### Registered MCP Tools (`HayatMcpHost`)

- **Read Tools (9)**: `get_life_overview`, `get_goals`, `get_projects`, `get_tasks`, `get_weekly_availability`, `get_habit_summary`, `analyze_productivity`, `get_wellbeing_summary`, `get_journal_summary`.
- **Approval-Gated Write Tools (10)**: `create_life_area`, `create_goal`, `create_project`, `create_task`, `update_task`, `reschedule_task`, `apply_weekly_plan`, `create_habit`, `create_journal_entry`, `generate_review_draft`.

### Provider Modes

- **Local Assistant (`local_assistant`)**: Default, zero external network calls, deterministic command & context inspection routing.
- **External OpenAI-Compatible (`openai_compatible`)**: Opt-in only; URL validated (`https:` or local `http://127.0.0.1` / `http://localhost`), requires explicit consent, and still funnels every write through the same Zod-validated MCP tool approval gate.
