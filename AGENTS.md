# AGENTS.md — HAYAT Engineering Instructions

> Status legend: sections titled **Planned** describe intended design and are **not yet implemented or installed**. The **Verified repository state** section is ground truth. Verify actual repo contents before assuming any package, script, or file exists.

## Verified repository state
- Initial scaffold on `main` (clean working tree at time of writing). Tracked content is only `.gitattributes`; there is no application/library source, no package manifests, and no CI workflows.
- No build, lint, typecheck, test, or run commands are configured in-repo. Do not invent commands or tooling assumptions.
- No other agent-instruction files exist (`CLAUDE.md`, `.cursor/rules/`, `.cursorrules`, `.github/copilot-instructions.md`, `opencode.json` not present).

## Repo convention
- `.gitattributes`: `* text=auto` (Git text/LF normalization) is the only repo-wide convention currently defined.

## Update rule
- When tooling or code is added, replace this file's state notes with verified, executable commands/entrypoints from manifests or CI (including any required command order and focused-test invocation).
- Until that happens, do not run or report fabricated build/test/lint commands.

## Product requirements reference
- The HAYAT SRS is `docs/SRS.md` (v1.0, Proposed Baseline). It is the product requirements source; this file is the engineering instruction source.
- When requirements are missing or ambiguous, ask for clarification rather than inventing behavior.

## Product vision and core principles (planned)
- HAYAT is a **local-first desktop application**: the user's data lives on the user's machine and the app works without a cloud backend or network dependency for core functionality.
- User data ownership, privacy, and durability come first; no hidden telemetry or silent external data transfer.
- Correctness over appearance of progress: never implement fake, placeholder, or stub functionality, and never claim a feature is complete unless it is implemented and tested.
- Strict layering with explicit validation at every boundary; deterministic, testable business logic separated from I/O.
- Every capability must be real, user-visible or user-invocable, and verifiable by tests.

## Technology stack (planned — none installed yet)
| Layer | Technology | Role |
| --- | --- | --- |
| Desktop shell | Electron | Main/renderer/preload process model, native desktop integration |
| Packaging | Electron Builder | distributable builds and installers |
| Build tooling | Vite | development server and bundling |
| Language | TypeScript | strict typing across main, preload, renderer |
| UI | React, Tailwind CSS, shadcn/ui | component UI, styling, accessible primitives |
| Visualization | Recharts | charts and data visualizations |
| Client state | Zustand | UI/client-side state only, not source of truth for persisted data |
| Persistence | SQLite, Drizzle ORM | local database, typed schema, queries, migrations |
| Validation | Zod | single source of truth for IPC contracts, tool arguments, and input validation |
| AI / integration | MCP TypeScript SDK | Model Context Protocol client/host integration in the main process |
| Testing | Vitest, Playwright | unit/integration tests and end-to-end desktop tests |

- **Planned ≠ installed**: there is currently no `package.json`, lockfile, `node_modules`, config, or source. Never assert a dependency is available until it is installed and verified in manifests.

## Architecture (planned)
Strict one-way dependency direction:

`Renderer → Preload IPC API → Main IPC Handlers → Application Services → Repositories → Database`

- **Electron Main Process**: sole owner of the SQLite connection, migrations, application services, IPC handlers, window lifecycle, and MCP client/host. Only layer allowed to touch native/OS APIs and the database.
- **Preload**: exposes a narrow, typed, versioned API via `contextBridge` using an explicit channel allowlist. Never exposes `ipcRenderer`, Node, Electron, or database handles wholesale.
- **Renderer Process**: React UI + Zustand for client/UI state. Communicates **only** through the preload-exposed IPC API. Never accesses SQLite, Node, or Electron modules directly.
- **Secure IPC**: typed channel contracts with Zod validation of inputs (and outputs where appropriate), structured error serialization, and least-privilege exposure per channel.
- **Application Services**: the **only** home for business logic, orchestration, transaction boundaries, validation of domain rules, and AI/MCP invocation. The sole layer callable by IPC handlers and AI/MCP tools.
- **Repositories**: the **only** data-access layer; typed Drizzle queries and persistence mapping. No business rules here.
- **Database**: local SQLite accessed exclusively via Drizzle from the main process, through repositories.

Hard boundaries:
- Never access SQLite directly from the renderer.
- All business logic must live in application services.
- All database access must go through repositories.
- AI agents must never bypass application services (no direct repository, SQL, or database calls from tools, handlers, or UI).
- Never reach around a layer "just for convenience"; add a typed channel/service/repository method instead.

## Coding standards and architectural rules
- Write strict TypeScript: avoid `any`; use `unknown` plus Zod parsing at boundaries; explicitly type public APIs, IPC payloads, and service interfaces.
- Define Zod schemas first for IPC contracts and external/tool inputs; derive TypeScript types from them where practical so schemas and types cannot drift.
- Validate **all** IPC inputs with Zod in the main process before they reach application services; return typed, structured errors without leaking raw stack traces or filesystem paths to the renderer.
- Keep IPC handlers thin: validate, delegate to an application service, return a result. No business logic or SQL in handlers.
- Keep repositories thin: persistence and mapping only. No validation of business rules or orchestration of other services.
- Keep components presentational: no business logic, no direct data access, no raw IPC channel strings scattered through UI code.
- No fake, placeholder, stub, or "TODO: return dummy data" implementations. No silent catch-and-ignore. No simulated success responses.
- Never claim a feature is complete unless it is implemented end-to-end and tested.

## Database and migration rules
- Drizzle schema files are the source of truth for tables, constraints, foreign keys, and indexes.
- Migrations are versioned, committed to the repository, and applied by the main process on startup before any service accepts requests — never from the renderer.
- Migrations are forward-only: never edit an already-applied migration; add a new one.
- Use transactions for multi-write operations and for migration steps; enforce referential integrity and constraints in the schema, not only in application code.
- Because data is local-first and user-owned, never run destructive migrations (drop table/column, data loss) without an explicit data-preservation or backup plan and user consent.
- All SQL goes through Drizzle repositories; no raw SQL strings in services, IPC handlers, preload, or renderer.
- Keep local database files out of Git (ensure `.gitignore` covers them before creating a DB).

## Electron security requirements
- `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`; enable `sandbox: true` where feasible.
- Strict Content Security Policy; no `eval`, no unsafe inline scripts, no arbitrary `file://` loading; disable dev tools and remote debugging in production builds.
- Restrict navigation and window creation: validate `will-navigate` and `setWindowOpenHandler`; open external URLs in the system browser after allowlist validation, never in an app window.
- Preload exposes only the minimal allowlisted API; never expose raw `ipcRenderer`, `require`, `process`, Node/Electron modules, or database handles.
- Treat all renderer input as untrusted: validate every IPC payload with Zod, enforce per-channel authorization, and serialize errors safely.
- Store any secrets (API keys, tokens) in OS secure storage (e.g. Electron `safeStorage`), never hardcoded, never logged, never sent to the renderer unnecessarily.
- Ship signed/packaged builds with Electron Builder; verify update artifacts before applying any auto-update.

## Frontend and UI/UX guidelines
- Build UI with React + TypeScript; use Tailwind CSS and shadcn/ui primitives; use Recharts for data visualization; use Zustand only for client/UI state.
- Persisted and domain state flows from the main process through the typed preload API; do not duplicate it as an unchecked local cache.
- Handle loading, empty, and error states explicitly with real UI; no hardcoded sample rows, fake metrics, or placeholder data.
- Accessibility by default: semantic HTML, keyboard navigation, visible focus states, appropriate ARIA, and readable contrast.
- Responsive, consistent layouts using shared design tokens/components; avoid one-off inline styling drift.
- Never block the UI thread with heavy work; heavy computation belongs in the main process or a worker.

## AI and MCP integration principles
- Host MCP integration in the **main process** via the MCP TypeScript SDK; the renderer never communicates with MCP servers directly.
- Expose AI/MCP capabilities to models only as tools that delegate to **application services**; never grant tools direct access to repositories, SQLite, or raw OS escape hatches.
- Treat all model output and tool arguments as untrusted input: validate every argument with Zod and enforce least-privilege scopes.
- Require explicit user confirmation for destructive or high-impact actions; never allow prompt-driven dynamic SQL or unreviewed file/system mutations.
- Local-first by default: any external AI provider call requires explicit user consent, clear disclosure of what data leaves the machine, and credentials held in OS secure storage.
- Make AI-initiated actions transparent and auditable to the user; no hidden background mutations.

## Sub-agent collaboration instructions
- Read this file before making changes, and re-verify actual repo state rather than assuming planned stack items exist.
- Work in small, well-scoped tasks with one clear owner per file/area; do not overwrite another agent's in-flight work.
- Agree on contracts (Zod schemas, TypeScript interfaces, IPC channel names) before splitting producer/consumer work across agents.
- Respect layer boundaries in every contribution; flag any design that would bypass application services or repositories.
- Do not install dependencies, initialize the project, or create application files unless explicitly asked.
- Report concrete verification results (commands run, files changed, tests passing) — never "should work" or "looks fine".
- Surface ambiguity and missing requirements instead of inventing behavior; especially do not invent HAYAT SRS content.

## Testing requirements
- Vitest for unit and integration tests: application services, repositories (against isolated temporary SQLite databases), Zod schemas, and IPC contracts.
- Playwright for end-to-end tests against the Electron app covering critical user flows and the preload/IPC boundary.
- Test real behavior, not mock echoes; no placeholder tests, no tests that only assert stubbed return values.
- Add tests for every new service, repository method, IPC channel, migration, and bug fix (regression test).
- Tests must be deterministic and self-contained: clean up temporary DBs/files, and never depend on developer machine state, external services, or network access.
- Once commands are configured, record the exact full-suite and focused single-test invocations in the Update rule section.

## Git conventions
- `main` is the baseline branch; create feature branches from `main` and keep changes focused and atomic.
- Use conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Never commit secrets, local SQLite/DB files, `.env`, `node_modules`, or build artifacts; establish `.gitignore` before introducing such files.
- Keep lockfiles in sync with package manifests; avoid committing conflicting generated files.
- Only commit when explicitly requested.
- Update this file whenever executable commands, architecture, or conventions change (see Update rule).

## Feature implementation workflow
1. Confirm the requirement against the HAYAT SRS (once available) or explicit user direction; do not invent scope.
2. Define contracts first: Zod schemas, TypeScript types, and IPC channel names.
3. If data changes: add a forward-only Drizzle schema change and migration.
4. Implement repository methods for persistence.
5. Implement business logic in an application service.
6. Wire a thin main-process IPC handler and expose the channel through preload.
7. Build the renderer UI against the typed preload API.
8. Write tests at each layer (unit → integration → E2E where applicable).
9. Verify using the real, executable commands recorded in this file; update this file if tooling or commands changed.
10. Report exactly what was implemented and what was verified; never claim unverified completion.

## Definition of Done
- Implemented end-to-end through the required layers with no bypasses: renderer → preload → IPC handler → application service → repository → database.
- All IPC inputs validated with Zod; no direct SQLite access from renderer; business logic confined to application services; all DB access through repositories.
- No fake, placeholder, or stub functionality; real loading, empty, and error states.
- Electron security settings and preload allowlist preserved.
- Tests added and passing (unit/integration, plus E2E for user-facing flows); no unjustified skipped or disabled tests.
- Typecheck, lint, formatting, and build pass using the verified commands once configured.
- `AGENTS.md` updated if commands, architecture, or conventions changed.
- Working tree contains no secrets, local database files, or generated artifacts.
