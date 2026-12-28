import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatabaseHandle } from '@main/db/connection';
import { applyMigrations } from '@main/db/migrate';
import { HayatMcpHost } from '@main/mcp/hayat-mcp-server';
import { AiRepository } from '@main/repositories/ai.repository';
import { FocusRepository } from '@main/repositories/focus.repository';
import { GoalsRepository } from '@main/repositories/goals.repository';
import { HabitsRepository } from '@main/repositories/habits.repository';
import { LifeRepository } from '@main/repositories/life.repository';
import { PlannerRepository } from '@main/repositories/planner.repository';
import { ProjectsRepository } from '@main/repositories/projects.repository';
import { TasksRepository } from '@main/repositories/tasks.repository';
import type { SecretStore } from '@main/security/secrets';
import { AiService } from '@main/services/ai.service';
import { AnalyticsService } from '@main/services/analytics.service';
import { FocusService } from '@main/services/focus.service';
import { GoalsService } from '@main/services/goals.service';
import { HabitsService } from '@main/services/habits.service';
import { LifeService } from '@main/services/life.service';
import { OverviewService } from '@main/services/overview.service';
import { PlannerService } from '@main/services/planner.service';
import { ProjectsService } from '@main/services/projects.service';
import { TasksService } from '@main/services/tasks.service';

const migrationsFolder = resolve('drizzle');
const TODAY = '2026-12-29';

class InMemoryTestSecretStore implements SecretStore {
  isEncryptionAvailable(): boolean {
    return true;
  }

  encrypt(plainText: string): string {
    return `enc:${Buffer.from(plainText, 'utf8').toString('base64')}`;
  }

  decrypt(cipherText: string): string {
    if (!cipherText.startsWith('enc:')) {
      throw new Error('Invalid cipher text');
    }
    return Buffer.from(cipherText.slice(4), 'base64').toString('utf8');
  }
}

describe('P4 AI assistant, MCP host, approval flow, and audit logging (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let mcpHost: HayatMcpHost;
  let aiService: AiService;
  let lifeService: LifeService;
  let tasksService: TasksService;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-p4-'));
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    applyMigrations(handle, migrationsFolder);

    const lifeRepo = new LifeRepository(handle);
    const goalsRepo = new GoalsRepository(handle);
    const projectsRepo = new ProjectsRepository(handle);
    const tasksRepo = new TasksRepository(handle);
    const plannerRepo = new PlannerRepository(handle);
    const focusRepo = new FocusRepository(handle);
    const habitsRepo = new HabitsRepository(handle);
    const aiRepo = new AiRepository(handle);

    lifeService = new LifeService(lifeRepo, goalsRepo, tasksRepo);
    const goalsService = new GoalsService(goalsRepo, lifeRepo, () => TODAY);
    const projectsService = new ProjectsService(projectsRepo, goalsRepo, tasksRepo, () => TODAY);
    tasksService = new TasksService(tasksRepo, lifeRepo, projectsRepo, () => TODAY);
    const plannerService = new PlannerService(plannerRepo, tasksRepo, () => TODAY);
    plannerService.initializeDefaults();
    const focusService = new FocusService(focusRepo, tasksRepo, () => TODAY);
    const habitsService = new HabitsService(habitsRepo, lifeRepo, () => TODAY);
    const overviewService = new OverviewService(
      lifeService,
      goalsService,
      projectsService,
      tasksService,
      plannerService,
      focusService,
      habitsService,
    );
    const analyticsService = new AnalyticsService(
      lifeRepo,
      goalsRepo,
      projectsRepo,
      tasksRepo,
      plannerRepo,
      focusRepo,
      habitsRepo,
      goalsService,
      projectsService,
      habitsService,
      () => TODAY,
    );

    mcpHost = new HayatMcpHost({
      lifeService,
      goalsService,
      projectsService,
      tasksService,
      plannerService,
      habitsService,
      overviewService,
      analyticsService,
    });
    aiService = new AiService(
      aiRepo,
      mcpHost,
      plannerService,
      new InMemoryTestSecretStore(),
      fetch,
      () => TODAY,
    );
  });

  afterEach(async () => {
    await mcpHost.close();
    handle.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('registers MCP tools over application services and executes read/write lifecycle with approval and rejection', async () => {
    lifeService.createArea({ name: 'Career' });

    const initial = await aiService.getState();
    expect(initial.config.providerType).toBe('local_assistant');
    expect(initial.mcpTools.map((t) => t.name)).toContain('get_life_overview');
    expect(initial.mcpTools.map((t) => t.name)).toContain('create_task');

    // Ask AI to create a task: must NOT create task until approved (FR-179, BR-050)
    const createTurn = await aiService.sendMessage({
      content: 'Create task: Prepare final presentation',
    });
    expect(createTurn.proposedActions).toHaveLength(1);
    const action = createTurn.proposedActions[0];
    expect(action?.approvalStatus).toBe('pending');
    expect(tasksService.listTasks({ view: 'all' }).tasks).toHaveLength(0);

    // Rejecting another proposal executes zero writes and records audit log (TC-015)
    const secondTurn = await aiService.sendMessage({
      conversationId: createTurn.conversation.id,
      content: 'Create habit: Evening reading',
    });
    const habitAction = secondTurn.proposedActions[0];
    expect(habitAction).toBeDefined();
    if (!habitAction) {
      return;
    }
    const rejected = aiService.rejectAction(habitAction.id);
    expect(rejected.approvalStatus).toBe('rejected');
    expect(rejected.executionStatus).toBe('cancelled');

    // Approving task proposal executes MCP tool via Client->Server and logs audit trail (TC-016)
    if (!action) {
      return;
    }
    await expect(aiService.approveAction(action.id, false)).rejects.toMatchObject({
      code: 'CONFIRMATION_REQUIRED',
    });
    const approved = await aiService.approveAction(action.id, true);
    expect(approved.approvalStatus).toBe('approved');
    expect(approved.executionStatus).toBe('executed');

    const tasks = tasksService.listTasks({ view: 'all' }).tasks;
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.title).toBe('Prepare final presentation');

    const stateAfter = await aiService.getState({ conversationId: createTurn.conversation.id });
    expect(stateAfter.auditLogs.some((log) => log.action === 'mcp.create_task.executed')).toBe(
      true,
    );
    expect(stateAfter.auditLogs.some((log) => log.action === 'mcp.create_habit.rejected')).toBe(
      true,
    );
  });

  it('encrypts API keys without exposing them and handles external provider failures gracefully', async () => {
    const failingFetch = vi.fn(async () => {
      throw new Error('Network offline');
    }) as unknown as typeof fetch;

    const aiRepo = new AiRepository(handle);
    const plannerService = new PlannerService(
      new PlannerRepository(handle),
      new TasksRepository(handle),
      () => TODAY,
    );
    const externalAi = new AiService(
      aiRepo,
      mcpHost,
      plannerService,
      new InMemoryTestSecretStore(),
      failingFetch,
      () => TODAY,
    );

    expect(() =>
      externalAi.updateConfig({
        providerType: 'openai_compatible',
        baseUrl: 'https://api.example.com/v1',
        model: 'gpt-4o-mini',
        apiKey: 'sk-secret-key-12345',
        allowExternalCalls: false,
      }),
    ).toThrowError(expect.objectContaining({ code: 'VALIDATION_ERROR' }));

    const saved = externalAi.updateConfig({
      providerType: 'openai_compatible',
      baseUrl: 'https://api.example.com/v1',
      model: 'gpt-4o-mini',
      apiKey: 'sk-secret-key-12345',
      allowExternalCalls: true,
    });
    expect(saved.hasApiKey).toBe(true);
    expect(JSON.stringify(saved)).not.toContain('sk-secret-key-12345');

    await expect(externalAi.sendMessage({ content: 'Summarize my tasks' })).rejects.toMatchObject({
      code: 'AI_PROVIDER_UNAVAILABLE',
    });
  });
});
