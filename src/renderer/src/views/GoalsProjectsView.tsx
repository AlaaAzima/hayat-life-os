import { useState } from 'react';
import { Archive, CheckCircle2, FolderKanban, Plus, Target, Trash2 } from 'lucide-react';
import type {
  GoalDetail,
  GoalHorizon,
  GoalPriority,
  ProjectDetail,
  ProjectStatus,
} from '@shared/ipc/contracts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

export function GoalsProjectsView(): React.JSX.Element {
  const {
    lifeAreas,
    goals,
    projects,
    includeArchivedGoals,
    includeArchivedProjects,
    language,
    busy,
    setIncludeArchivedGoals,
    setIncludeArchivedProjects,
    setActiveSection,
    createGoal,
    updateGoal,
    createGoalMilestone,
    updateGoalMilestone,
    deleteGoalMilestone,
    createProject,
    updateProject,
    createProjectMilestone,
    updateProjectMilestone,
    deleteProjectMilestone,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const [tab, setTab] = useState<'goals' | 'projects'>('goals');
  const activeAreas = lifeAreas.filter((area) => area.status === 'active');

  const [goalAreaId, setGoalAreaId] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDescription, setGoalDescription] = useState('');
  const [goalHorizon, setGoalHorizon] = useState<GoalHorizon>('quarterly');
  const [goalPriority, setGoalPriority] = useState<GoalPriority>('medium');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalMilestoneDrafts, setGoalMilestoneDrafts] = useState<Record<string, string>>({});

  const [editingGoal, setEditingGoal] = useState<GoalDetail | null>(null);
  const [editGoalTitle, setEditGoalTitle] = useState('');
  const [editGoalProgress, setEditGoalProgress] = useState('0');
  const [editGoalTargetDate, setEditGoalTargetDate] = useState('');

  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectStatus, setProjectStatus] = useState<ProjectStatus>('active');
  const [projectDeadline, setProjectDeadline] = useState('');
  const [selectedGoalIds, setSelectedGoalIds] = useState<string[]>([]);
  const [projectMilestoneDrafts, setProjectMilestoneDrafts] = useState<Record<string, string>>({});

  const [editingProject, setEditingProject] = useState<ProjectDetail | null>(null);
  const [editProjectTitle, setEditProjectTitle] = useState('');
  const [editProjectStatus, setEditProjectStatus] = useState<ProjectStatus>('active');
  const [editProjectDeadline, setEditProjectDeadline] = useState('');
  const [editProjectGoalIds, setEditProjectGoalIds] = useState<string[]>([]);

  const effectiveGoalAreaId = goalAreaId || activeAreas[0]?.id || '';

  async function handleCreateGoal(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!effectiveGoalAreaId) {
      return;
    }
    const ok = await createGoal({
      lifeAreaId: effectiveGoalAreaId,
      title: goalTitle,
      description: goalDescription,
      horizon: goalHorizon,
      priority: goalPriority,
      targetDate: goalTargetDate ? goalTargetDate : null,
    });
    if (ok) {
      setGoalTitle('');
      setGoalDescription('');
      setGoalTargetDate('');
    }
  }

  async function handleCreateProject(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await createProject({
      title: projectTitle,
      description: projectDescription,
      status: projectStatus,
      deadline: projectDeadline ? projectDeadline : null,
      goalIds: selectedGoalIds,
    });
    if (ok) {
      setProjectTitle('');
      setProjectDescription('');
      setProjectDeadline('');
      setSelectedGoalIds([]);
    }
  }

  function toggleGoalSelection(id: string, list: string[], setter: (next: string[]) => void): void {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Goals & Projects', 'الأهداف والمشاريع')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Connect measurable outcomes to life areas, milestones, and executable projects.',
              'اربط نتائجك القابلة للقياس بمجالات الحياة ومراحل التقدّم والمشاريع التنفيذية.',
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant={tab === 'goals' ? 'default' : 'outline'} onClick={() => setTab('goals')}>
            <Target className="h-4 w-4" />
            {t('Goals', 'الأهداف')} ({goals.length})
          </Button>
          <Button
            variant={tab === 'projects' ? 'default' : 'outline'}
            onClick={() => setTab('projects')}
          >
            <FolderKanban className="h-4 w-4" />
            {t('Projects', 'المشاريع')} ({projects.length})
          </Button>
        </div>
      </div>

      {tab === 'goals' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{t('New Goal', 'هدف جديد')}</CardTitle>
              <CardDescription>
                {t('Every goal belongs to an active life area.', 'كل هدف يرتبط بمجال حياة نشط.')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeAreas.length === 0 ? (
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground">
                    {t(
                      'Create an active life area first before defining a goal.',
                      'أنشئ مجال حياة نشط أولاً قبل إضافة هدف جديد.',
                    )}
                  </p>
                  <Button variant="outline" onClick={() => setActiveSection('life')}>
                    {t('Go to My Life', 'الانتقال إلى حياتي')}
                  </Button>
                </div>
              ) : (
                <form onSubmit={(e) => void handleCreateGoal(e)} className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="goal-area" className="text-xs font-medium">
                      {t('Life Area', 'مجال الحياة')}
                    </label>
                    <Select
                      id="goal-area"
                      value={effectiveGoalAreaId}
                      onChange={(e) => setGoalAreaId(e.target.value)}
                    >
                      {activeAreas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="goal-title" className="text-xs font-medium">
                      {t('Goal Title', 'عنوان الهدف')}
                    </label>
                    <Input
                      id="goal-title"
                      placeholder={t('e.g. Complete graduation thesis', 'مثال: إنهاء مشروع التخرج')}
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="goal-horizon" className="text-xs font-medium">
                        {t('Horizon', 'الإطار الزمني')}
                      </label>
                      <Select
                        id="goal-horizon"
                        value={goalHorizon}
                        onChange={(e) => setGoalHorizon(e.target.value as GoalHorizon)}
                      >
                        <option value="annual">{t('Annual', 'سنوي')}</option>
                        <option value="quarterly">{t('Quarterly', 'ربع سنوي')}</option>
                        <option value="monthly">{t('Monthly', 'شهري')}</option>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="goal-priority" className="text-xs font-medium">
                        {t('Priority', 'الأولوية')}
                      </label>
                      <Select
                        id="goal-priority"
                        value={goalPriority}
                        onChange={(e) => setGoalPriority(e.target.value as GoalPriority)}
                      >
                        <option value="low">{t('Low', 'منخفضة')}</option>
                        <option value="medium">{t('Medium', 'متوسطة')}</option>
                        <option value="high">{t('High', 'عالية')}</option>
                        <option value="critical">{t('Critical', 'حرجة')}</option>
                      </Select>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="goal-target-date" className="text-xs font-medium">
                      {t('Target Date', 'التاريخ المستهدف')}
                    </label>
                    <Input
                      id="goal-target-date"
                      type="date"
                      value={goalTargetDate}
                      onChange={(e) => setGoalTargetDate(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="goal-description" className="text-xs font-medium">
                      {t('Description', 'الوصف')}
                    </label>
                    <Textarea
                      id="goal-description"
                      placeholder={t(
                        'Measurable outcome details...',
                        'تفاصيل النتيجة القابلة للقياس...',
                      )}
                      value={goalDescription}
                      onChange={(e) => setGoalDescription(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={busy || !goalTitle.trim()}>
                    <Plus className="h-4 w-4" />
                    {t('Create goal', 'إنشاء الهدف')}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {t('Goals', 'الأهداف')} ({goals.length})
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void setIncludeArchivedGoals(!includeArchivedGoals)}
              >
                {includeArchivedGoals
                  ? t('Hide archived', 'إخفاء المؤرشفة')
                  : t('Show archived', 'عرض المؤرشفة')}
              </Button>
            </div>

            {goals.length === 0 ? (
              <EmptyState
                title={t('No goals yet', 'لا توجد أهداف بعد')}
                description={t(
                  'Create a goal on the left and add milestones to track measurable progress.',
                  'أضف هدفاً ثم قسّمه إلى مراحل لمتابعة التقدّم الفعلي.',
                )}
              />
            ) : (
              goals.map((goal) => {
                const milestoneDraft = goalMilestoneDrafts[goal.id] ?? '';
                return (
                  <Card key={goal.id} className="hayat-hover-row">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle>{goal.title}</CardTitle>
                          {goal.description ? (
                            <CardDescription className="mt-1">{goal.description}</CardDescription>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="primary">{goal.lifeAreaName}</Badge>
                          <Badge variant="outline">{labelValue(language, goal.horizon)}</Badge>
                          <Badge variant="outline">{labelValue(language, goal.priority)}</Badge>
                          {goal.isDelayed ? (
                            <Badge variant="destructive">{t('Delayed', 'متأخر')}</Badge>
                          ) : null}
                          <Badge variant={goal.status === 'completed' ? 'success' : 'default'}>
                            {labelValue(language, goal.status)}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            {goal.targetDate
                              ? `${t('Target', 'المستهدف')} ${goal.targetDate}`
                              : t('No target date', 'بدون تاريخ محدد')}
                            {goal.linkedProjects.length > 0
                              ? ` · ${goal.linkedProjects.length} ${t('linked project(s)', 'مشاريع مرتبطة')}`
                              : ''}
                          </span>
                          <span>{goal.progress}%</span>
                        </div>
                        <ProgressBar value={goal.progress} label={`${goal.title} progress`} />
                      </div>

                      <div className="space-y-2 rounded-lg border bg-surface-subtle/80 p-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t('Milestones', 'المراحل')} ({goal.milestones.length})
                        </p>
                        {goal.milestones.map((milestone) => (
                          <div
                            key={milestone.id}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void updateGoalMilestone({
                                  id: milestone.id,
                                  status:
                                    milestone.status === 'completed' ? 'pending' : 'completed',
                                })
                              }
                              className="flex items-center gap-2 text-start"
                            >
                              <CheckCircle2
                                className={
                                  milestone.status === 'completed'
                                    ? 'h-4 w-4 text-success'
                                    : 'h-4 w-4 text-muted-foreground'
                                }
                              />
                              <span
                                className={
                                  milestone.status === 'completed'
                                    ? 'line-through text-muted-foreground'
                                    : ''
                                }
                              >
                                {milestone.title}
                              </span>
                            </button>
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={`Delete milestone ${milestone.title}`}
                              onClick={() => void deleteGoalMilestone(milestone.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!milestoneDraft.trim()) {
                              return;
                            }
                            const ok = await createGoalMilestone({
                              goalId: goal.id,
                              title: milestoneDraft,
                            });
                            if (ok) {
                              setGoalMilestoneDrafts((prev) => ({ ...prev, [goal.id]: '' }));
                            }
                          }}
                          className="flex gap-2 pt-1"
                        >
                          <Input
                            aria-label={`New milestone for ${goal.title}`}
                            placeholder={t('Add milestone...', 'أضف مرحلة جديدة...')}
                            value={milestoneDraft}
                            onChange={(e) =>
                              setGoalMilestoneDrafts((prev) => ({
                                ...prev,
                                [goal.id]: e.target.value,
                              }))
                            }
                          />
                          <Button type="submit" size="sm" disabled={busy || !milestoneDraft.trim()}>
                            {t('Add', 'إضافة')}
                          </Button>
                        </form>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingGoal(goal);
                            setEditGoalTitle(goal.title);
                            setEditGoalProgress(String(goal.progress));
                            setEditGoalTargetDate(goal.targetDate ?? '');
                          }}
                        >
                          {t('Edit', 'تعديل')}
                        </Button>
                        {goal.status !== 'completed' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            sound="complete"
                            onClick={() =>
                              void updateGoal({ id: goal.id, status: 'completed', progress: 100 })
                            }
                          >
                            {t('Mark complete', 'تحديد كمكتمل')}
                          </Button>
                        ) : null}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void updateGoal({
                              id: goal.id,
                              status: goal.status === 'archived' ? 'active' : 'archived',
                            })
                          }
                        >
                          <Archive className="h-3.5 w-3.5" />
                          {goal.status === 'archived'
                            ? t('Restore', 'استعادة')
                            : t('Archive', 'أرشفة')}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>{t('New Project', 'مشروع جديد')}</CardTitle>
              <CardDescription>
                {t(
                  'Group tasks and milestones toward one or more goals.',
                  'اجمع المهام والمراحل التنفيذية لخدمة هدف أو أكثر.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleCreateProject(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="project-title" className="text-xs font-medium">
                    {t('Project Title', 'عنوان المشروع')}
                  </label>
                  <Input
                    id="project-title"
                    placeholder={t('e.g. HAYAT v1 Desktop Release', 'مثال: إطلاق النسخة الأولى')}
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="project-status" className="text-xs font-medium">
                      {t('Status', 'الحالة')}
                    </label>
                    <Select
                      id="project-status"
                      value={projectStatus}
                      onChange={(e) => setProjectStatus(e.target.value as ProjectStatus)}
                    >
                      <option value="planned">{t('Planned', 'مخطط')}</option>
                      <option value="active">{t('Active', 'نشط')}</option>
                      <option value="on_hold">{t('On hold', 'متوقف مؤقتاً')}</option>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="project-deadline" className="text-xs font-medium">
                      {t('Deadline', 'الموعد النهائي')}
                    </label>
                    <Input
                      id="project-deadline"
                      type="date"
                      value={projectDeadline}
                      onChange={(e) => setProjectDeadline(e.target.value)}
                    />
                  </div>
                </div>
                {goals.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium">
                      {t('Link to Goals', 'ربط بالأهداف')}
                    </span>
                    <div className="flex max-h-32 flex-col gap-1 overflow-y-auto rounded-md border p-2 text-xs">
                      {goals.map((goal) => (
                        <label key={goal.id} className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedGoalIds.includes(goal.id)}
                            onChange={() =>
                              toggleGoalSelection(goal.id, selectedGoalIds, setSelectedGoalIds)
                            }
                          />
                          <span>{goal.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="flex flex-col gap-1">
                  <label htmlFor="project-description" className="text-xs font-medium">
                    {t('Description', 'الوصف')}
                  </label>
                  <Textarea
                    id="project-description"
                    placeholder={t('Scope and deliverables...', 'نطاق المشروع والمخرجات...')}
                    value={projectDescription}
                    onChange={(e) => setProjectDescription(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={busy || !projectTitle.trim()}>
                  <Plus className="h-4 w-4" />
                  {t('Create project', 'إنشاء المشروع')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {t('Projects', 'المشاريع')} ({projects.length})
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void setIncludeArchivedProjects(!includeArchivedProjects)}
              >
                {includeArchivedProjects
                  ? t('Hide archived', 'إخفاء المؤرشفة')
                  : t('Show archived', 'عرض المؤرشفة')}
              </Button>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                title={t('No projects yet', 'لا توجد مشاريع بعد')}
                description={t(
                  'Create a project on the left to group milestones and tasks.',
                  'أضف مشروعاً لتجميع المهام والمراحل المرتبطة.',
                )}
              />
            ) : (
              projects.map((project) => {
                const milestoneDraft = projectMilestoneDrafts[project.id] ?? '';
                return (
                  <Card key={project.id} className="hayat-hover-row">
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle>{project.title}</CardTitle>
                          {project.description ? (
                            <CardDescription className="mt-1">
                              {project.description}
                            </CardDescription>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {project.linkedGoals.map((goal) => (
                            <Badge key={goal.id} variant="primary">
                              {goal.title}
                            </Badge>
                          ))}
                          {project.isDelayed ? (
                            <Badge variant="destructive">{t('Delayed', 'متأخر')}</Badge>
                          ) : null}
                          <Badge variant={project.status === 'completed' ? 'success' : 'default'}>
                            {labelValue(language, project.status)}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>
                            {project.completedTasks}/{project.totalTasks}{' '}
                            {t('tasks completed', 'مهام مكتملة')}
                            {project.deadline
                              ? ` · ${t('Deadline', 'الموعد')} ${project.deadline}`
                              : ''}
                          </span>
                          <span>{project.progress}%</span>
                        </div>
                        <ProgressBar value={project.progress} label={`${project.title} progress`} />
                      </div>

                      <div className="space-y-2 rounded-lg border bg-surface-subtle/80 p-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t('Project Milestones', 'مراحل المشروع')} ({project.milestones.length})
                        </p>
                        {project.milestones.map((milestone) => (
                          <div
                            key={milestone.id}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void updateProjectMilestone({
                                  id: milestone.id,
                                  status:
                                    milestone.status === 'completed' ? 'pending' : 'completed',
                                })
                              }
                              className="flex items-center gap-2 text-start"
                            >
                              <CheckCircle2
                                className={
                                  milestone.status === 'completed'
                                    ? 'h-4 w-4 text-success'
                                    : 'h-4 w-4 text-muted-foreground'
                                }
                              />
                              <span
                                className={
                                  milestone.status === 'completed'
                                    ? 'line-through text-muted-foreground'
                                    : ''
                                }
                              >
                                {milestone.title}
                              </span>
                            </button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void deleteProjectMilestone(milestone.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!milestoneDraft.trim()) {
                              return;
                            }
                            const ok = await createProjectMilestone({
                              projectId: project.id,
                              title: milestoneDraft,
                            });
                            if (ok) {
                              setProjectMilestoneDrafts((prev) => ({
                                ...prev,
                                [project.id]: '',
                              }));
                            }
                          }}
                          className="flex gap-2 pt-1"
                        >
                          <Input
                            aria-label={`New milestone for ${project.title}`}
                            placeholder={t('Add project milestone...', 'أضف مرحلة للمشروع...')}
                            value={milestoneDraft}
                            onChange={(e) =>
                              setProjectMilestoneDrafts((prev) => ({
                                ...prev,
                                [project.id]: e.target.value,
                              }))
                            }
                          />
                          <Button type="submit" size="sm" disabled={busy || !milestoneDraft.trim()}>
                            {t('Add', 'إضافة')}
                          </Button>
                        </form>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingProject(project);
                            setEditProjectTitle(project.title);
                            setEditProjectStatus(project.status);
                            setEditProjectDeadline(project.deadline ?? '');
                            setEditProjectGoalIds(project.linkedGoals.map((g) => g.id));
                          }}
                        >
                          {t('Edit', 'تعديل')}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void updateProject({
                              id: project.id,
                              status: project.status === 'archived' ? 'active' : 'archived',
                            })
                          }
                        >
                          <Archive className="h-3.5 w-3.5" />
                          {project.status === 'archived'
                            ? t('Restore', 'استعادة')
                            : t('Archive', 'أرشفة')}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      <Dialog open={editingGoal !== null} onOpenChange={(open) => !open && setEditingGoal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Edit Goal', 'تعديل الهدف')}</DialogTitle>
            <DialogDescription>
              {t(
                'Adjust title, target date, or measurable progress.',
                'تعديل العنوان أو التاريخ المستهدف أو نسبة التقدّم.',
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingGoal) {
                return;
              }
              const parsed = Number(editGoalProgress);
              const ok = await updateGoal({
                id: editingGoal.id,
                title: editGoalTitle,
                progress: Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0,
                targetDate: editGoalTargetDate ? editGoalTargetDate : null,
              });
              if (ok) {
                setEditingGoal(null);
              }
            }}
            className="mt-4 flex flex-col gap-3"
          >
            <Input
              aria-label="Edit goal title"
              value={editGoalTitle}
              onChange={(e) => setEditGoalTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                aria-label="Edit goal progress"
                type="number"
                min="0"
                max="100"
                value={editGoalProgress}
                onChange={(e) => setEditGoalProgress(e.target.value)}
              />
              <Input
                aria-label="Edit goal target date"
                type="date"
                value={editGoalTargetDate}
                onChange={(e) => setEditGoalTargetDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel', 'إلغاء')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy}>
                {t('Save goal', 'حفظ الهدف')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editingProject !== null}
        onOpenChange={(open) => !open && setEditingProject(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Edit Project', 'تعديل المشروع')}</DialogTitle>
            <DialogDescription>
              {t(
                'Update project status, deadline, and linked goals.',
                'تحديث حالة المشروع والموعد النهائي والأهداف المرتبطة.',
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingProject) {
                return;
              }
              const ok = await updateProject({
                id: editingProject.id,
                title: editProjectTitle,
                status: editProjectStatus,
                deadline: editProjectDeadline ? editProjectDeadline : null,
                goalIds: editProjectGoalIds,
              });
              if (ok) {
                setEditingProject(null);
              }
            }}
            className="mt-4 flex flex-col gap-3"
          >
            <Input
              aria-label="Edit project title"
              value={editProjectTitle}
              onChange={(e) => setEditProjectTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                aria-label="Edit project status"
                value={editProjectStatus}
                onChange={(e) => setEditProjectStatus(e.target.value as ProjectStatus)}
              >
                <option value="planned">{t('Planned', 'مخطط')}</option>
                <option value="active">{t('Active', 'نشط')}</option>
                <option value="on_hold">{t('On hold', 'متوقف مؤقتاً')}</option>
                <option value="completed">{t('Completed', 'مكتمل')}</option>
                <option value="archived">{t('Archived', 'مؤرشف')}</option>
              </Select>
              <Input
                aria-label="Edit project deadline"
                type="date"
                value={editProjectDeadline}
                onChange={(e) => setEditProjectDeadline(e.target.value)}
              />
            </div>
            {goals.length > 0 ? (
              <div className="flex max-h-32 flex-col gap-1 overflow-y-auto rounded-md border p-2 text-xs">
                {goals.map((goal) => (
                  <label key={goal.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editProjectGoalIds.includes(goal.id)}
                      onChange={() =>
                        toggleGoalSelection(goal.id, editProjectGoalIds, setEditProjectGoalIds)
                      }
                    />
                    <span>{goal.title}</span>
                  </label>
                ))}
              </div>
            ) : null}
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel', 'إلغاء')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy}>
                {t('Save project', 'حفظ المشروع')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
