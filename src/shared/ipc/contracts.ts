import { z } from 'zod';
import { IPC_CHANNELS } from './channels';
import {
  DeletedResponseSchema,
  LifeAreaSchema,
  LifeCreateAreaRequestSchema,
  LifeCreateVisionRequestSchema,
  LifeDeleteVisionRequestSchema,
  LifeListAreasRequestSchema,
  LifeListAreasResponseSchema,
  LifeListVisionsResponseSchema,
  LifeUpdateAreaRequestSchema,
  LifeUpdateVisionRequestSchema,
  LifeVisionSchema,
} from './contracts/life';
import {
  GoalDetailSchema,
  GoalsCreateMilestoneRequestSchema,
  GoalsCreateRequestSchema,
  GoalsDeleteMilestoneRequestSchema,
  GoalsListRequestSchema,
  GoalsListResponseSchema,
  GoalsUpdateMilestoneRequestSchema,
  GoalsUpdateRequestSchema,
} from './contracts/goals';
import {
  ProjectDetailSchema,
  ProjectsCreateMilestoneRequestSchema,
  ProjectsCreateRequestSchema,
  ProjectsDeleteMilestoneRequestSchema,
  ProjectsListRequestSchema,
  ProjectsListResponseSchema,
  ProjectsUpdateMilestoneRequestSchema,
  ProjectsUpdateRequestSchema,
} from './contracts/projects';
import {
  OverviewSummaryResponseSchema,
  TaskDetailSchema,
  TasksCreateRequestSchema,
  TasksDeleteRequestSchema,
  TasksDependencyRequestSchema,
  TasksListRequestSchema,
  TasksListResponseSchema,
  TasksPostponeRequestSchema,
  TasksUpdateRequestSchema,
} from './contracts/tasks';
import {
  AvailabilityRuleSchema,
  CalendarEventSchema,
  PlannerApplyProposalRequestSchema,
  PlannerApplyProposalResponseSchema,
  PlannerCreateEventRequestSchema,
  PlannerCreateTimeBlockRequestSchema,
  PlannerDeleteEventRequestSchema,
  PlannerDeleteTimeBlockRequestSchema,
  PlannerGenerateProposalRequestSchema,
  PlannerOverviewRequestSchema,
  PlannerOverviewResponseSchema,
  PlannerProposalResponseSchema,
  PlannerSetAvailabilityRuleRequestSchema,
  PlannerUpdateTimeBlockRequestSchema,
  TimeBlockDetailSchema,
} from './contracts/planner';
import {
  FocusListRequestSchema,
  FocusLogInterruptionRequestSchema,
  FocusSessionDetailSchema,
  FocusSessionIdRequestSchema,
  FocusStartRequestSchema,
  FocusStateResponseSchema,
  FocusStopRequestSchema,
} from './contracts/focus';
import {
  HabitDetailSchema,
  HabitsCreateRequestSchema,
  HabitsListRequestSchema,
  HabitsListResponseSchema,
  HabitsLogRequestSchema,
  HabitsUpdateRequestSchema,
  RoutineDetailSchema,
  RoutinesCreateRequestSchema,
  RoutinesDeleteRequestSchema,
  RoutinesUpdateRequestSchema,
} from './contracts/habits';
import { AnalyticsReportRequestSchema, AnalyticsReportResponseSchema } from './contracts/analytics';
import {
  AiActionViewSchema,
  AiApproveActionRequestSchema,
  AiConversationSummarySchema,
  AiCreateConversationRequestSchema,
  AiGetStateRequestSchema,
  AiGetStateResponseSchema,
  AiProviderConfigViewSchema,
  AiRejectActionRequestSchema,
  AiSendMessageRequestSchema,
  AiSendMessageResponseSchema,
  AiUpdateConfigRequestSchema,
} from './contracts/ai';
import {
  AppCategorySchema,
  DistractionLogViewSchema,
  PhoneFreeSessionViewSchema,
  ReductionPlanViewSchema,
  ScreenTimeLogViewSchema,
  UsageLimitViewSchema,
  WellbeingCreateCategoryRequestSchema,
  WellbeingCreateReductionPlanRequestSchema,
  WellbeingDeleteIdRequestSchema,
  WellbeingImportScreenTimeRequestSchema,
  WellbeingImportScreenTimeResponseSchema,
  WellbeingLogDistractionRequestSchema,
  WellbeingLogScreenTimeRequestSchema,
  WellbeingOverviewRequestSchema,
  WellbeingOverviewResponseSchema,
  WellbeingSetUsageLimitRequestSchema,
  WellbeingStartPhoneFreeRequestSchema,
  WellbeingStopPhoneFreeRequestSchema,
  WellbeingUpdateCategoryRequestSchema,
  WellbeingUpdateReductionPlanRequestSchema,
} from './contracts/wellbeing';
import {
  GratitudeEntryViewSchema,
  JournalCreateEntryRequestSchema,
  JournalCreateGratitudeRequestSchema,
  JournalCreateNoteRequestSchema,
  JournalCreateReviewRequestSchema,
  JournalDeleteIdRequestSchema,
  JournalEntryViewSchema,
  JournalGenerateReviewDraftRequestSchema,
  JournalOverviewRequestSchema,
  JournalOverviewResponseSchema,
  JournalUpdateEntryRequestSchema,
  JournalUpdateNoteRequestSchema,
  JournalUpdateReviewRequestSchema,
  PersonalNoteViewSchema,
  ReflectionReviewViewSchema,
} from './contracts/journal';

export * from './contracts/life';
export * from './contracts/goals';
export * from './contracts/projects';
export * from './contracts/tasks';
export * from './contracts/planner';
export * from './contracts/focus';
export * from './contracts/habits';
export * from './contracts/analytics';
export * from './contracts/ai';
export * from './contracts/wellbeing';
export * from './contracts/journal';

export const ThemeSchema = z.enum(['light', 'dark', 'system']);
export type Theme = z.infer<typeof ThemeSchema>;

export const LanguageSchema = z.enum(['en', 'ar']);
export type Language = z.infer<typeof LanguageSchema>;

export const SoundSchema = z.enum(['on', 'off']);
export type SoundPreference = z.infer<typeof SoundSchema>;

export const SettingKeySchema = z.enum(['theme', 'language', 'sound']);
export type SettingKey = z.infer<typeof SettingKeySchema>;

export const EmptyRequestSchema = z.object({}).strict();

export const AppSystemStatusSchema = z.object({
  appName: z.literal('HAYAT'),
  appVersion: z.string(),
  electronVersion: z.string(),
  nodeVersion: z.string(),
  databasePath: z.string(),
  databaseSizeBytes: z.number().int().nonnegative(),
  appliedMigrations: z.number().int().nonnegative(),
  integrity: z.enum(['ok', 'error']),
  integrityMessage: z.string(),
});
export type AppSystemStatus = z.infer<typeof AppSystemStatusSchema>;

export const SettingsGetRequestSchema = z.object({ key: SettingKeySchema }).strict();
export const SettingsGetResponseSchema = z.object({ value: z.string() });
export type SettingsGetResponse = z.infer<typeof SettingsGetResponseSchema>;

export const SettingsSetRequestSchema = z.discriminatedUnion('key', [
  z.object({ key: z.literal('theme'), value: ThemeSchema }).strict(),
  z.object({ key: z.literal('language'), value: LanguageSchema }).strict(),
  z.object({ key: z.literal('sound'), value: SoundSchema }).strict(),
]);
export const SettingsSetResponseSchema = z.discriminatedUnion('key', [
  z.object({ key: z.literal('theme'), value: ThemeSchema }),
  z.object({ key: z.literal('language'), value: LanguageSchema }),
  z.object({ key: z.literal('sound'), value: SoundSchema }),
]);
export type SettingsSetResponse = z.infer<typeof SettingsSetResponseSchema>;

export const BackupCreateRequestSchema = z.object({ destinationPath: z.string().min(1) }).strict();
export const BackupCreateResponseSchema = z.object({
  filePath: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type BackupCreateResponse = z.infer<typeof BackupCreateResponseSchema>;

export const BackupRestoreRequestSchema = z
  .object({ filePath: z.string().min(1), confirm: z.literal(true) })
  .strict();
export const BackupRestoreResponseSchema = z.object({
  restoredAt: z.string(),
  integrity: z.literal('ok'),
});
export type BackupRestoreResponse = z.infer<typeof BackupRestoreResponseSchema>;

export const IPC_CONTRACTS = {
  [IPC_CHANNELS.APP_GET_SYSTEM_STATUS]: {
    request: EmptyRequestSchema,
    response: AppSystemStatusSchema,
  },
  [IPC_CHANNELS.SETTINGS_GET]: {
    request: SettingsGetRequestSchema,
    response: SettingsGetResponseSchema,
  },
  [IPC_CHANNELS.SETTINGS_SET]: {
    request: SettingsSetRequestSchema,
    response: SettingsSetResponseSchema,
  },
  [IPC_CHANNELS.BACKUP_CREATE]: {
    request: BackupCreateRequestSchema,
    response: BackupCreateResponseSchema,
  },
  [IPC_CHANNELS.BACKUP_RESTORE]: {
    request: BackupRestoreRequestSchema,
    response: BackupRestoreResponseSchema,
  },
  [IPC_CHANNELS.OVERVIEW_GET]: {
    request: EmptyRequestSchema,
    response: OverviewSummaryResponseSchema,
  },
  [IPC_CHANNELS.LIFE_LIST_AREAS]: {
    request: LifeListAreasRequestSchema,
    response: LifeListAreasResponseSchema,
  },
  [IPC_CHANNELS.LIFE_CREATE_AREA]: {
    request: LifeCreateAreaRequestSchema,
    response: LifeAreaSchema,
  },
  [IPC_CHANNELS.LIFE_UPDATE_AREA]: {
    request: LifeUpdateAreaRequestSchema,
    response: LifeAreaSchema,
  },
  [IPC_CHANNELS.LIFE_LIST_VISIONS]: {
    request: EmptyRequestSchema,
    response: LifeListVisionsResponseSchema,
  },
  [IPC_CHANNELS.LIFE_CREATE_VISION]: {
    request: LifeCreateVisionRequestSchema,
    response: LifeVisionSchema,
  },
  [IPC_CHANNELS.LIFE_UPDATE_VISION]: {
    request: LifeUpdateVisionRequestSchema,
    response: LifeVisionSchema,
  },
  [IPC_CHANNELS.LIFE_DELETE_VISION]: {
    request: LifeDeleteVisionRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.GOALS_LIST]: {
    request: GoalsListRequestSchema,
    response: GoalsListResponseSchema,
  },
  [IPC_CHANNELS.GOALS_CREATE]: {
    request: GoalsCreateRequestSchema,
    response: GoalDetailSchema,
  },
  [IPC_CHANNELS.GOALS_UPDATE]: {
    request: GoalsUpdateRequestSchema,
    response: GoalDetailSchema,
  },
  [IPC_CHANNELS.GOALS_CREATE_MILESTONE]: {
    request: GoalsCreateMilestoneRequestSchema,
    response: GoalDetailSchema,
  },
  [IPC_CHANNELS.GOALS_UPDATE_MILESTONE]: {
    request: GoalsUpdateMilestoneRequestSchema,
    response: GoalDetailSchema,
  },
  [IPC_CHANNELS.GOALS_DELETE_MILESTONE]: {
    request: GoalsDeleteMilestoneRequestSchema,
    response: GoalDetailSchema,
  },
  [IPC_CHANNELS.PROJECTS_LIST]: {
    request: ProjectsListRequestSchema,
    response: ProjectsListResponseSchema,
  },
  [IPC_CHANNELS.PROJECTS_CREATE]: {
    request: ProjectsCreateRequestSchema,
    response: ProjectDetailSchema,
  },
  [IPC_CHANNELS.PROJECTS_UPDATE]: {
    request: ProjectsUpdateRequestSchema,
    response: ProjectDetailSchema,
  },
  [IPC_CHANNELS.PROJECTS_CREATE_MILESTONE]: {
    request: ProjectsCreateMilestoneRequestSchema,
    response: ProjectDetailSchema,
  },
  [IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE]: {
    request: ProjectsUpdateMilestoneRequestSchema,
    response: ProjectDetailSchema,
  },
  [IPC_CHANNELS.PROJECTS_DELETE_MILESTONE]: {
    request: ProjectsDeleteMilestoneRequestSchema,
    response: ProjectDetailSchema,
  },
  [IPC_CHANNELS.TASKS_LIST]: {
    request: TasksListRequestSchema,
    response: TasksListResponseSchema,
  },
  [IPC_CHANNELS.TASKS_CREATE]: {
    request: TasksCreateRequestSchema,
    response: TaskDetailSchema,
  },
  [IPC_CHANNELS.TASKS_UPDATE]: {
    request: TasksUpdateRequestSchema,
    response: TaskDetailSchema,
  },
  [IPC_CHANNELS.TASKS_POSTPONE]: {
    request: TasksPostponeRequestSchema,
    response: TaskDetailSchema,
  },
  [IPC_CHANNELS.TASKS_ADD_DEPENDENCY]: {
    request: TasksDependencyRequestSchema,
    response: TaskDetailSchema,
  },
  [IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY]: {
    request: TasksDependencyRequestSchema,
    response: TaskDetailSchema,
  },
  [IPC_CHANNELS.TASKS_DELETE]: {
    request: TasksDeleteRequestSchema,
    response: DeletedResponseSchema,
  },

  [IPC_CHANNELS.PLANNER_GET_OVERVIEW]: {
    request: PlannerOverviewRequestSchema,
    response: PlannerOverviewResponseSchema,
  },
  [IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE]: {
    request: PlannerSetAvailabilityRuleRequestSchema,
    response: AvailabilityRuleSchema,
  },
  [IPC_CHANNELS.PLANNER_CREATE_EVENT]: {
    request: PlannerCreateEventRequestSchema,
    response: CalendarEventSchema,
  },
  [IPC_CHANNELS.PLANNER_DELETE_EVENT]: {
    request: PlannerDeleteEventRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK]: {
    request: PlannerCreateTimeBlockRequestSchema,
    response: TimeBlockDetailSchema,
  },
  [IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK]: {
    request: PlannerUpdateTimeBlockRequestSchema,
    response: TimeBlockDetailSchema,
  },
  [IPC_CHANNELS.PLANNER_DELETE_TIME_BLOCK]: {
    request: PlannerDeleteTimeBlockRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL]: {
    request: PlannerGenerateProposalRequestSchema,
    response: PlannerProposalResponseSchema,
  },
  [IPC_CHANNELS.PLANNER_APPLY_PROPOSAL]: {
    request: PlannerApplyProposalRequestSchema,
    response: PlannerApplyProposalResponseSchema,
  },

  [IPC_CHANNELS.FOCUS_GET_STATE]: {
    request: FocusListRequestSchema,
    response: FocusStateResponseSchema,
  },
  [IPC_CHANNELS.FOCUS_START]: {
    request: FocusStartRequestSchema,
    response: FocusSessionDetailSchema,
  },
  [IPC_CHANNELS.FOCUS_PAUSE]: {
    request: FocusSessionIdRequestSchema,
    response: FocusSessionDetailSchema,
  },
  [IPC_CHANNELS.FOCUS_RESUME]: {
    request: FocusSessionIdRequestSchema,
    response: FocusSessionDetailSchema,
  },
  [IPC_CHANNELS.FOCUS_STOP]: {
    request: FocusStopRequestSchema,
    response: FocusSessionDetailSchema,
  },
  [IPC_CHANNELS.FOCUS_LOG_INTERRUPTION]: {
    request: FocusLogInterruptionRequestSchema,
    response: FocusSessionDetailSchema,
  },

  [IPC_CHANNELS.HABITS_LIST]: {
    request: HabitsListRequestSchema,
    response: HabitsListResponseSchema,
  },
  [IPC_CHANNELS.HABITS_CREATE]: {
    request: HabitsCreateRequestSchema,
    response: HabitDetailSchema,
  },
  [IPC_CHANNELS.HABITS_UPDATE]: {
    request: HabitsUpdateRequestSchema,
    response: HabitDetailSchema,
  },
  [IPC_CHANNELS.HABITS_LOG]: {
    request: HabitsLogRequestSchema,
    response: HabitDetailSchema,
  },
  [IPC_CHANNELS.ROUTINES_CREATE]: {
    request: RoutinesCreateRequestSchema,
    response: RoutineDetailSchema,
  },
  [IPC_CHANNELS.ROUTINES_UPDATE]: {
    request: RoutinesUpdateRequestSchema,
    response: RoutineDetailSchema,
  },
  [IPC_CHANNELS.ROUTINES_DELETE]: {
    request: RoutinesDeleteRequestSchema,
    response: DeletedResponseSchema,
  },

  [IPC_CHANNELS.ANALYTICS_GET_REPORT]: {
    request: AnalyticsReportRequestSchema,
    response: AnalyticsReportResponseSchema,
  },

  [IPC_CHANNELS.AI_GET_STATE]: {
    request: AiGetStateRequestSchema,
    response: AiGetStateResponseSchema,
  },
  [IPC_CHANNELS.AI_UPDATE_CONFIG]: {
    request: AiUpdateConfigRequestSchema,
    response: AiProviderConfigViewSchema,
  },
  [IPC_CHANNELS.AI_CREATE_CONVERSATION]: {
    request: AiCreateConversationRequestSchema,
    response: AiConversationSummarySchema,
  },
  [IPC_CHANNELS.AI_SEND_MESSAGE]: {
    request: AiSendMessageRequestSchema,
    response: AiSendMessageResponseSchema,
  },
  [IPC_CHANNELS.AI_APPROVE_ACTION]: {
    request: AiApproveActionRequestSchema,
    response: AiActionViewSchema,
  },
  [IPC_CHANNELS.AI_REJECT_ACTION]: {
    request: AiRejectActionRequestSchema,
    response: AiActionViewSchema,
  },

  [IPC_CHANNELS.WELLBEING_GET_OVERVIEW]: {
    request: WellbeingOverviewRequestSchema,
    response: WellbeingOverviewResponseSchema,
  },
  [IPC_CHANNELS.WELLBEING_CREATE_CATEGORY]: {
    request: WellbeingCreateCategoryRequestSchema,
    response: AppCategorySchema,
  },
  [IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY]: {
    request: WellbeingUpdateCategoryRequestSchema,
    response: AppCategorySchema,
  },
  [IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME]: {
    request: WellbeingLogScreenTimeRequestSchema,
    response: ScreenTimeLogViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME]: {
    request: WellbeingImportScreenTimeRequestSchema,
    response: WellbeingImportScreenTimeResponseSchema,
  },
  [IPC_CHANNELS.WELLBEING_DELETE_SCREEN_TIME]: {
    request: WellbeingDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.WELLBEING_LOG_DISTRACTION]: {
    request: WellbeingLogDistractionRequestSchema,
    response: DistractionLogViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_DELETE_DISTRACTION]: {
    request: WellbeingDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.WELLBEING_START_PHONE_FREE]: {
    request: WellbeingStartPhoneFreeRequestSchema,
    response: PhoneFreeSessionViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE]: {
    request: WellbeingStopPhoneFreeRequestSchema,
    response: PhoneFreeSessionViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT]: {
    request: WellbeingSetUsageLimitRequestSchema,
    response: UsageLimitViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_DELETE_USAGE_LIMIT]: {
    request: WellbeingDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN]: {
    request: WellbeingCreateReductionPlanRequestSchema,
    response: ReductionPlanViewSchema,
  },
  [IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN]: {
    request: WellbeingUpdateReductionPlanRequestSchema,
    response: ReductionPlanViewSchema,
  },

  [IPC_CHANNELS.JOURNAL_GET_OVERVIEW]: {
    request: JournalOverviewRequestSchema,
    response: JournalOverviewResponseSchema,
  },
  [IPC_CHANNELS.JOURNAL_CREATE_ENTRY]: {
    request: JournalCreateEntryRequestSchema,
    response: JournalEntryViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_UPDATE_ENTRY]: {
    request: JournalUpdateEntryRequestSchema,
    response: JournalEntryViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_DELETE_ENTRY]: {
    request: JournalDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE]: {
    request: JournalCreateGratitudeRequestSchema,
    response: GratitudeEntryViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_DELETE_GRATITUDE]: {
    request: JournalDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.JOURNAL_CREATE_REVIEW]: {
    request: JournalCreateReviewRequestSchema,
    response: ReflectionReviewViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_UPDATE_REVIEW]: {
    request: JournalUpdateReviewRequestSchema,
    response: ReflectionReviewViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_DELETE_REVIEW]: {
    request: JournalDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
  [IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT]: {
    request: JournalGenerateReviewDraftRequestSchema,
    response: ReflectionReviewViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_CREATE_NOTE]: {
    request: JournalCreateNoteRequestSchema,
    response: PersonalNoteViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_UPDATE_NOTE]: {
    request: JournalUpdateNoteRequestSchema,
    response: PersonalNoteViewSchema,
  },
  [IPC_CHANNELS.JOURNAL_DELETE_NOTE]: {
    request: JournalDeleteIdRequestSchema,
    response: DeletedResponseSchema,
  },
} as const;

export type IpcContracts = typeof IPC_CONTRACTS;
export type IpcRequest<C extends keyof IpcContracts> = z.infer<IpcContracts[C]['request']>;
export type IpcResponse<C extends keyof IpcContracts> = z.infer<IpcContracts[C]['response']>;
