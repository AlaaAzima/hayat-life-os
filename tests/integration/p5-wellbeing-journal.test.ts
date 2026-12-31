import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseHandle } from '@main/db/connection';
import { applyMigrations } from '@main/db/migrate';
import { HayatMcpHost } from '@main/mcp/hayat-mcp-server';
import { AiRepository } from '@main/repositories/ai.repository';
import { FocusRepository } from '@main/repositories/focus.repository';
import { GoalsRepository } from '@main/repositories/goals.repository';
import { HabitsRepository } from '@main/repositories/habits.repository';
import { JournalRepository } from '@main/repositories/journal.repository';
import { LifeRepository } from '@main/repositories/life.repository';
import { PlannerRepository } from '@main/repositories/planner.repository';
import { ProjectsRepository } from '@main/repositories/projects.repository';
import { TasksRepository } from '@main/repositories/tasks.repository';
import { WellbeingRepository } from '@main/repositories/wellbeing.repository';
import type { SecretStore } from '@main/security/secrets';
import { AiService } from '@main/services/ai.service';
import { AnalyticsService } from '@main/services/analytics.service';
import { FocusService } from '@main/services/focus.service';
import { GoalsService } from '@main/services/goals.service';
import { HabitsService } from '@main/services/habits.service';
import { JournalService } from '@main/services/journal.service';
import { LifeService } from '@main/services/life.service';
import { OverviewService } from '@main/services/overview.service';
import { PlannerService } from '@main/services/planner.service';
import { ProjectsService } from '@main/services/projects.service';
import { TasksService } from '@main/services/tasks.service';
import { WellbeingService } from '@main/services/wellbeing.service';

const migrationsFolder = resolve('drizzle');
const TODAY = '2026-12-29';

class TestSecretStore implements SecretStore {
  isEncryptionAvailable(): boolean {
    return true;
  }
  encrypt(plainText: string): string {
    return plainText;
  }
  decrypt(cipherText: string): string {
    return cipherText;
  }
}

describe('Digital Wellbeing & Journal/Reflection modules (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let wellbeingService: WellbeingService;
  let journalService: JournalService;
  let tasksService: TasksService;
  let habitsService: HabitsService;
  let analyticsService: AnalyticsService;
  let mcpHost: HayatMcpHost;
  let aiService: AiService;
  let nowMs: number;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-wb-jr-'));
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    applyMigrations(handle, migrationsFolder);
    nowMs = new Date('2026-12-29T10:00:00.000Z').getTime();

    const lifeRepo = new LifeRepository(handle);
    const goalsRepo = new GoalsRepository(handle);
    const projectsRepo = new ProjectsRepository(handle);
    const tasksRepo = new TasksRepository(handle);
    const plannerRepo = new PlannerRepository(handle);
    const focusRepo = new FocusRepository(handle);
    const habitsRepo = new HabitsRepository(handle);
    const wellbeingRepo = new WellbeingRepository(handle);
    const journalRepo = new JournalRepository(handle);
    const aiRepo = new AiRepository(handle);

    const lifeService = new LifeService(lifeRepo, goalsRepo, tasksRepo);
    const goalsService = new GoalsService(goalsRepo, lifeRepo, () => TODAY);
    const projectsService = new ProjectsService(projectsRepo, goalsRepo, tasksRepo, () => TODAY);
    tasksService = new TasksService(tasksRepo, lifeRepo, projectsRepo, () => TODAY);
    const plannerService = new PlannerService(plannerRepo, tasksRepo, () => TODAY);
    plannerService.initializeDefaults();
    const focusService = new FocusService(
      focusRepo,
      tasksRepo,
      () => TODAY,
      () => new Date(nowMs),
    );
    habitsService = new HabitsService(habitsRepo, lifeRepo, () => TODAY);

    wellbeingService = new WellbeingService(
      wellbeingRepo,
      () => TODAY,
      () => new Date(nowMs),
    );
    journalService = new JournalService(
      journalRepo,
      lifeRepo,
      tasksRepo,
      focusRepo,
      habitsRepo,
      wellbeingRepo,
      () => TODAY,
      () => new Date(nowMs),
    );

    const overviewService = new OverviewService(
      lifeService,
      goalsService,
      projectsService,
      tasksService,
      plannerService,
      focusService,
      habitsService,
    );
    analyticsService = new AnalyticsService(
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
      wellbeingRepo,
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
      wellbeingService,
      journalService,
    });
    aiService = new AiService(
      aiRepo,
      mcpHost,
      plannerService,
      new TestSecretStore(),
      undefined,
      () => TODAY,
    );
  });

  afterEach(async () => {
    await mcpHost.close();
    handle.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('tracks categorized screen time (manual vs imported, recorded vs estimated), limits, distractions, and phone-free sessions', () => {
    const social = wellbeingService.createCategory({
      name: 'Social Media',
      classification: 'distracting',
    });
    const dev = wellbeingService.createCategory({
      name: 'Engineering',
      classification: 'productive',
    });

    wellbeingService.logScreenTime({
      applicationName: 'VS Code',
      categoryId: dev.id,
      durationMinutes: 120,
      source: 'manual',
      measurementKind: 'recorded',
      logDate: '2026-12-27',
    });

    wellbeingService.logScreenTime({
      applicationName: 'X',
      categoryId: social.id,
      durationMinutes: 40,
      source: 'manual',
      measurementKind: 'estimated',
      logDate: '2026-12-28',
    });

    const imported = wellbeingService.importScreenTime({
      format: 'csv',
      rawContent:
        'application,minutes,date,category,kind\nInstagram,75,2026-12-29,Social Media,recorded',
    });
    expect(imported.importedCount).toBe(1);
    expect(imported.logs[0]?.source).toBe('imported');

    const limit = wellbeingService.setUsageLimit({
      categoryId: social.id,
      dailyLimitMinutes: 60,
    });
    expect(limit.todayMinutes).toBe(75);
    expect(limit.isExceeded).toBe(true);

    wellbeingService.createReductionPlan({
      title: 'Reduce Social Scrolling',
      categoryId: social.id,
      baselineMinutes: 90,
      targetMinutes: 45,
      startDate: '2026-12-27',
      endDate: '2026-12-31',
    });

    wellbeingService.logDistraction({
      trigger: 'Notification ping',
      applicationName: 'Instagram',
      durationMinutes: 15,
      description: 'Checked feed during coding block',
    });

    const pf = wellbeingService.startPhoneFreeSession({ plannedMinutes: 30, notes: 'Deep work' });
    nowMs += 30 * 60 * 1000;
    const completedPf = wellbeingService.stopPhoneFreeSession({
      sessionId: pf.id,
      status: 'completed',
    });
    expect(completedPf.actualMinutes).toBe(30);

    const overview = wellbeingService.getOverview({
      startDate: '2026-12-23',
      endDate: TODAY,
    });
    expect(overview.summary.totalMinutes).toBe(235);
    expect(overview.summary.manualMinutes).toBe(160);
    expect(overview.summary.importedMinutes).toBe(75);
    expect(overview.summary.recordedMinutes).toBe(195);
    expect(overview.summary.estimatedMinutes).toBe(40);
    expect(overview.summary.productiveMinutes).toBe(120);
    expect(overview.summary.distractingMinutes).toBe(115);
    expect(overview.summary.totalPhoneFreeMinutes).toBe(30);
    expect(overview.summary.totalDistractionEvents).toBe(1);
    expect(overview.summary.isPatternDataSufficient).toBe(true);

    const report = analyticsService.getReport({ startDate: '2026-12-27', endDate: TODAY });
    expect(report.screenTimeSummary.totalMinutes).toBe(235);
    expect(report.screenTimeSummary.importedMinutes).toBe(75);
    expect(report.screenTimeSummary.phoneFreeMinutes).toBe(30);
  });

  it('persists journal entries, gratitude, pinned notes, and data-backed review drafts via service & AI approval', async () => {
    const task = tasksService.createTask({ title: 'Finish SRS modules', status: 'pending' });
    tasksService.updateTask({ id: task.id, status: 'completed' });
    const habit = habitsService.createHabit({ name: 'Morning Walk' });
    habitsService.logHabit({ habitId: habit.id, logDate: TODAY, completed: true, value: 1 });

    journalService.createEntry({
      entryDate: TODAY,
      title: 'Strong finish',
      content: 'Completed the final two HAYAT modules locally.',
      mood: 'energized',
      energyLevel: 5,
      dailyReflection: 'Keep phone outside the study room.',
    });
    journalService.createGratitude({ entryDate: TODAY, content: 'Calm focus session' });
    journalService.createNote({
      title: 'Architecture idea',
      content: 'Keep all MCP tools routed strictly through services.',
      pinned: true,
    });

    const overview = journalService.getOverview({});
    expect(overview.summary.totalEntries).toBe(1);
    expect(overview.summary.totalGratitudeEntries).toBe(1);
    expect(overview.summary.totalNotes).toBe(1);
    expect(overview.summary.averageEnergy).toBe(5);
    expect(overview.summary.latestMood).toBe('energized');

    // Ask AI assistant to draft a weekly review -> approve via MCP -> stored in reflection_reviews & audit_logs
    const turn = await aiService.sendMessage({ content: 'Generate weekly review' });
    expect(turn.proposedActions.length).toBe(1);
    expect(turn.proposedActions[0]?.toolName).toBe('generate_review_draft');

    const executed = await aiService.approveAction(turn.proposedActions[0]!.id, true);
    expect(executed.executionStatus).toBe('executed');

    const updatedJournal = journalService.getOverview({ reviewType: 'weekly' });
    expect(updatedJournal.reviews.length).toBe(1);
    expect(updatedJournal.reviews[0]?.isAiGenerated).toBe(true);
    expect(updatedJournal.reviews[0]?.summary).toContain('1 task(s) completed');
  });
});
