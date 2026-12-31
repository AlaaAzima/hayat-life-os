import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  Link2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { TaskDetail, TaskPriority, TaskStatus, TaskViewFilter } from '@shared/ipc/contracts';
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
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

const VIEW_TABS: ReadonlyArray<{
  readonly id: TaskViewFilter;
  readonly en: string;
  readonly ar: string;
}> = [
  { id: 'inbox', en: 'Smart Inbox', ar: 'صندوق الوارد الذكي' },
  { id: 'all', en: 'All Tasks', ar: 'كل المهام' },
  { id: 'upcoming', en: 'Upcoming', ar: 'القادمة' },
  { id: 'overdue', en: 'Overdue', ar: 'المتأخرة' },
  { id: 'completed', en: 'Completed', ar: 'المكتملة' },
];

export function TasksInboxView(): React.JSX.Element {
  const {
    tasks,
    lifeAreas,
    projects,
    taskView,
    taskSearch,
    language,
    busy,
    setTaskView,
    setTaskSearch,
    createTask,
    updateTask,
    postponeTask,
    addTaskDependency,
    removeTaskDependency,
    deleteTask,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const activeAreas = lifeAreas.filter((area) => area.status === 'active');
  const activeProjects = projects.filter((project) => project.status !== 'archived');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('inbox');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [depSelections, setDepSelections] = useState<Record<string, string>>({});

  const [postponingTask, setPostponingTask] = useState<TaskDetail | null>(null);
  const [postponeDate, setPostponeDate] = useState('');
  const [postponeReason, setPostponeReason] = useState('');

  const [editingTask, setEditingTask] = useState<TaskDetail | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');
  const [editStatus, setEditStatus] = useState<TaskStatus>('pending');
  const [editLifeAreaId, setEditLifeAreaId] = useState('');
  const [editProjectId, setEditProjectId] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editEstimated, setEditEstimated] = useState('');
  const [editActual, setEditActual] = useState('0');
  const [editTags, setEditTags] = useState('');

  const [deletingTask, setDeletingTask] = useState<TaskDetail | null>(null);

  const visibleTasks = priorityFilter
    ? tasks.filter((task) => task.priority === priorityFilter)
    : tasks;

  function parseTagList(raw: string): string[] {
    return raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  async function handleCreateTask(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const est = estimatedMinutes ? Number(estimatedMinutes) : null;
    const ok = await createTask({
      title,
      description,
      priority,
      status,
      lifeAreaId: lifeAreaId || null,
      projectId: projectId || null,
      dueDate: dueDate || null,
      estimatedMinutes: est && Number.isFinite(est) ? Math.round(est) : null,
      tagNames: parseTagList(tagsInput),
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setDueDate('');
      setEstimatedMinutes('');
      setTagsInput('');
    }
  }

  function openEditTask(task: TaskDetail): void {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditLifeAreaId(task.lifeAreaId ?? '');
    setEditProjectId(task.projectId ?? '');
    setEditDueDate(task.dueDate ?? '');
    setEditEstimated(task.estimatedMinutes !== null ? String(task.estimatedMinutes) : '');
    setEditActual(String(task.actualMinutes));
    setEditTags(task.tags.map((tag) => tag.name).join(', '));
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Tasks & Smart Inbox', 'المهام وصندوق الوارد الذكي')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Capture uncategorized items quickly, organize into life areas and projects, and track dependencies.',
              'التقط المهام سريعاً، ثم نظّمها داخل مجالات الحياة والمشاريع وتابع التبعيات وسجل التأجيلات.',
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {VIEW_TABS.map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={taskView === tab.id ? 'default' : 'outline'}
              onClick={() => setTaskView(tab.id)}
            >
              {t(tab.en, tab.ar)}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>{t('Create Task', 'إضافة مهمة')}</CardTitle>
            <CardDescription>
              {t(
                'Leave area/project blank to drop into Smart Inbox, or organize immediately.',
                'اترك المجال والمشروع فارغين للإضافة في صندوق الوارد أو نظّم المهمة مباشرة.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleCreateTask(e)} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="task-title" className="text-xs font-medium">
                  {t('Title', 'العنوان')}
                </label>
                <Input
                  id="task-title"
                  placeholder={t('What needs to be done?', 'ما الذي يجب إنجازه؟')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-status" className="text-xs font-medium">
                    {t('Destination', 'الوجهة')}
                  </label>
                  <Select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  >
                    <option value="inbox">{t('Smart Inbox', 'صندوق الوارد الذكي')}</option>
                    <option value="pending">
                      {t('Organized (Pending)', 'مُنظّمة (قيد الانتظار)')}
                    </option>
                    <option value="in_progress">{t('In Progress', 'قيد التنفيذ')}</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-priority" className="text-xs font-medium">
                    {t('Priority', 'الأولوية')}
                  </label>
                  <Select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  >
                    <option value="low">{t('Low', 'منخفضة')}</option>
                    <option value="medium">{t('Medium', 'متوسطة')}</option>
                    <option value="high">{t('High', 'عالية')}</option>
                    <option value="urgent">{t('Urgent', 'عاجلة')}</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-area" className="text-xs font-medium">
                    {t('Life Area', 'مجال الحياة')}
                  </label>
                  <Select
                    id="task-area"
                    value={lifeAreaId}
                    onChange={(e) => setLifeAreaId(e.target.value)}
                  >
                    <option value="">{t('Unassigned', 'غير محدد')}</option>
                    {activeAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-project" className="text-xs font-medium">
                    {t('Project', 'المشروع')}
                  </label>
                  <Select
                    id="task-project"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                  >
                    <option value="">{t('Unassigned', 'غير محدد')}</option>
                    {activeProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-due" className="text-xs font-medium">
                    {t('Due Date', 'تاريخ الاستحقاق')}
                  </label>
                  <Input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="task-est" className="text-xs font-medium">
                    {t('Est. Minutes', 'المدة المقدّرة (د)')}
                  </label>
                  <Input
                    id="task-est"
                    type="number"
                    min="1"
                    max="1440"
                    placeholder={t('e.g. 45', 'مثال: 45')}
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="task-tags" className="text-xs font-medium">
                  {t('Tags (comma-separated)', 'الوسوم (مفصولة بفاصلة)')}
                </label>
                <Input
                  id="task-tags"
                  placeholder={t('deep-work, study', 'تركيز, دراسة')}
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="task-desc" className="text-xs font-medium">
                  {t('Notes', 'ملاحظات')}
                </label>
                <Textarea
                  id="task-desc"
                  placeholder={t('Context or checklist...', 'تفاصيل أو خطوات مساعدة...')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy || !title.trim()}>
                <Plus className="h-4 w-4" />
                {t('Add task', 'إضافة المهمة')}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Filter tasks by keyword"
              placeholder={t('Filter by title or notes...', 'تصفية بالعنوان أو الملاحظات...')}
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="max-w-[160px]"
            >
              <option value="">{t('All priorities', 'كل الأولويات')}</option>
              <option value="urgent">{t('Urgent', 'عاجلة')}</option>
              <option value="high">{t('High', 'عالية')}</option>
              <option value="medium">{t('Medium', 'متوسطة')}</option>
              <option value="low">{t('Low', 'منخفضة')}</option>
            </Select>
          </div>

          {visibleTasks.length === 0 ? (
            <EmptyState
              title={t('No tasks in this view', 'لا توجد مهام في هذا العرض')}
              description={t(
                'Capture a task from the form or header quick-capture bar, or switch views above.',
                'أضف مهمة من النموذج أو شريط الالتقاط السريع بالأعلى أو بدّل الفلتر.',
              )}
            />
          ) : (
            visibleTasks.map((task) => {
              const otherTasks = tasks.filter(
                (candidate) =>
                  candidate.id !== task.id &&
                  !task.dependsOn.some((dep) => dep.id === candidate.id),
              );
              const selectedDep = depSelections[task.id] ?? '';
              const showHistory = expandedHistoryId === task.id;

              return (
                <Card key={task.id} className="hayat-hover-row">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle
                          className={
                            task.status === 'completed' ? 'line-through text-muted-foreground' : ''
                          }
                        >
                          {task.title}
                        </CardTitle>
                        {task.description ? (
                          <CardDescription className="mt-1">{task.description}</CardDescription>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge
                          variant={
                            task.priority === 'urgent' || task.priority === 'high'
                              ? 'warning'
                              : 'outline'
                          }
                        >
                          {labelValue(language, task.priority)}
                        </Badge>
                        <Badge variant={task.status === 'completed' ? 'success' : 'default'}>
                          {labelValue(language, task.status)}
                        </Badge>
                        {task.isOverdue ? (
                          <Badge variant="destructive">{t('Overdue', 'متأخرة')}</Badge>
                        ) : null}
                        {task.lifeAreaName ? (
                          <Badge variant="primary">{task.lifeAreaName}</Badge>
                        ) : null}
                        {task.projectTitle ? (
                          <Badge variant="outline">{task.projectTitle}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {task.dueDate ? (
                        <span>
                          {t('Due:', 'الاستحقاق:')} {task.dueDate}
                        </span>
                      ) : null}
                      {task.originalDueDate && task.originalDueDate !== task.dueDate ? (
                        <span>
                          {t('Original due:', 'الأصلي:')} {task.originalDueDate}
                        </span>
                      ) : null}
                      {task.estimatedMinutes !== null ? (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {t('Est', 'المقدّر')} {task.estimatedMinutes}
                          {t('m', 'د')} · {t('Actual', 'الفعلي')} {task.actualMinutes}
                          {t('m', 'د')}
                        </span>
                      ) : null}
                      {task.tags.map((tag) => (
                        <Badge key={tag.id} variant="outline">
                          #{tag.name}
                        </Badge>
                      ))}
                    </div>

                    {task.dependsOn.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Link2 className="h-3.5 w-3.5" />
                          {t('Depends on:', 'تعتمد على:')}
                        </span>
                        {task.dependsOn.map((dep) => (
                          <span
                            key={dep.id}
                            className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5"
                          >
                            {dep.title} ({labelValue(language, dep.status)})
                            <button
                              type="button"
                              aria-label={`Remove dependency ${dep.title}`}
                              onClick={() =>
                                void removeTaskDependency({
                                  taskId: task.id,
                                  dependsOnTaskId: dep.id,
                                })
                              }
                              className="ms-1 text-muted-foreground hover:text-destructive"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {otherTasks.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Select
                          aria-label={`Add prerequisite for ${task.title}`}
                          value={selectedDep}
                          onChange={(e) =>
                            setDepSelections((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          className="max-w-xs text-xs"
                        >
                          <option value="">
                            {t('Link prerequisite task...', 'ربط مهمة سابقة مطلوبة...')}
                          </option>
                          {otherTasks.map((candidate) => (
                            <option key={candidate.id} value={candidate.id}>
                              {candidate.title}
                            </option>
                          ))}
                        </Select>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy || !selectedDep}
                          onClick={async () => {
                            if (!selectedDep) {
                              return;
                            }
                            const ok = await addTaskDependency({
                              taskId: task.id,
                              dependsOnTaskId: selectedDep,
                            });
                            if (ok) {
                              setDepSelections((prev) => ({ ...prev, [task.id]: '' }));
                            }
                          }}
                        >
                          {t('Add dependency', 'ربط اعتمادية')}
                        </Button>
                      </div>
                    ) : null}

                    {showHistory && task.history.length > 0 ? (
                      <div className="space-y-1 rounded-lg border bg-surface-subtle/80 p-2.5 text-xs">
                        {task.history.map((entry) => (
                          <div key={entry.id} className="flex flex-wrap justify-between gap-2">
                            <span>
                              {entry.oldStatus ? `${labelValue(language, entry.oldStatus)} → ` : ''}
                              <strong>{labelValue(language, entry.newStatus)}</strong>
                              {entry.reason ? ` (${entry.reason})` : ''}
                            </span>
                            <span className="text-muted-foreground">
                              {entry.createdAt.slice(0, 10)}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap justify-end gap-2">
                      {task.status === 'inbox' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void updateTask({ id: task.id, status: 'pending' })}
                        >
                          {t('Organize', 'تنظيم')}
                        </Button>
                      ) : null}
                      {task.status !== 'completed' ? (
                        <Button
                          size="sm"
                          sound="complete"
                          onClick={() => void updateTask({ id: task.id, status: 'completed' })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('Complete', 'إتمام')}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void updateTask({ id: task.id, status: 'pending' })}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t('Reopen', 'إعادة فتح')}
                        </Button>
                      )}
                      {task.status !== 'completed' && task.status !== 'cancelled' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPostponingTask(task);
                            setPostponeDate(task.dueDate ?? '');
                            setPostponeReason('');
                          }}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          {t('Postpone', 'تأجيل')}
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExpandedHistoryId(showHistory ? null : task.id)}
                      >
                        <History className="h-3.5 w-3.5" />
                        {t('History', 'السجل')} ({task.history.length})
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openEditTask(task)}>
                        {t('Edit', 'تعديل')}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => setDeletingTask(task)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <Dialog
        open={postponingTask !== null}
        onOpenChange={(open) => !open && setPostponingTask(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Postpone Task', 'تأجيل المهمة')}</DialogTitle>
            <DialogDescription>
              {t(
                `Reschedule "${postponingTask?.title}" while preserving its original due date in history.`,
                `إعادة جدولة "${postponingTask?.title}" مع الاحتفاظ بتاريخ الاستحقاق الأصلي في السجل.`,
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!postponingTask) {
                return;
              }
              const ok = await postponeTask({
                id: postponingTask.id,
                newDueDate: postponeDate,
                reason: postponeReason,
              });
              if (ok) {
                setPostponingTask(null);
              }
            }}
            className="mt-4 flex flex-col gap-3"
          >
            <Input
              aria-label="New due date"
              type="date"
              value={postponeDate}
              onChange={(e) => setPostponeDate(e.target.value)}
              required
            />
            <Textarea
              aria-label="Postponement reason"
              placeholder={t('Why is this task being postponed?', 'ما سبب تأجيل هذه المهمة؟')}
              value={postponeReason}
              onChange={(e) => setPostponeReason(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel', 'إلغاء')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy || !postponeDate || !postponeReason.trim()}>
                {t('Save postponement', 'حفظ التأجيل')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={editingTask !== null} onOpenChange={(open) => !open && setEditingTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Edit Task', 'تعديل المهمة')}</DialogTitle>
            <DialogDescription>
              {t(
                'Organize assignment, schedule, tags, and duration.',
                'تعديل التفاصيل والتصنيف والجدول والمدة.',
              )}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingTask) {
                return;
              }
              const est = editEstimated ? Number(editEstimated) : null;
              const actual = Number(editActual);
              const ok = await updateTask({
                id: editingTask.id,
                title: editTitle,
                priority: editPriority,
                status: editStatus,
                lifeAreaId: editLifeAreaId || null,
                projectId: editProjectId || null,
                dueDate: editDueDate || null,
                estimatedMinutes: est && Number.isFinite(est) ? Math.round(est) : null,
                actualMinutes: Number.isFinite(actual) ? Math.max(0, Math.round(actual)) : 0,
                tagNames: parseTagList(editTags),
              });
              if (ok) {
                setEditingTask(null);
              }
            }}
            className="mt-4 flex flex-col gap-3"
          >
            <Input
              aria-label="Edit task title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                aria-label="Edit task status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
              >
                <option value="inbox">{t('Inbox', 'صندوق الوارد')}</option>
                <option value="pending">{t('Pending', 'قيد الانتظار')}</option>
                <option value="scheduled">{t('Scheduled', 'مُجدولة')}</option>
                <option value="in_progress">{t('In Progress', 'قيد التنفيذ')}</option>
                <option value="completed">{t('Completed', 'مكتمل')}</option>
                <option value="postponed">{t('Postponed', 'مؤجلة')}</option>
                <option value="cancelled">{t('Cancelled', 'ملغي')}</option>
              </Select>
              <Select
                aria-label="Edit task priority"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
              >
                <option value="low">{t('Low', 'منخفضة')}</option>
                <option value="medium">{t('Medium', 'متوسطة')}</option>
                <option value="high">{t('High', 'عالية')}</option>
                <option value="urgent">{t('Urgent', 'عاجلة')}</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select
                aria-label="Edit task life area"
                value={editLifeAreaId}
                onChange={(e) => setEditLifeAreaId(e.target.value)}
              >
                <option value="">{t('No life area', 'بدون مجال حياة')}</option>
                {activeAreas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Edit task project"
                value={editProjectId}
                onChange={(e) => setEditProjectId(e.target.value)}
              >
                <option value="">{t('No project', 'بدون مشروع')}</option>
                {activeProjects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input
                aria-label="Edit task due date"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
              <Input
                aria-label="Edit estimated minutes"
                type="number"
                min="1"
                placeholder={t('Est min', 'المقدّر (د)')}
                value={editEstimated}
                onChange={(e) => setEditEstimated(e.target.value)}
              />
              <Input
                aria-label="Edit actual minutes"
                type="number"
                min="0"
                placeholder={t('Actual min', 'الفعلي (د)')}
                value={editActual}
                onChange={(e) => setEditActual(e.target.value)}
              />
            </div>
            <Input
              aria-label="Edit task tags"
              placeholder={t('comma-separated tags', 'وسوم مفصولة بفاصلة')}
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('Cancel', 'إلغاء')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy}>
                {t('Save task', 'حفظ المهمة')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deletingTask !== null} onOpenChange={(open) => !open && setDeletingTask(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Delete Task', 'حذف المهمة')}</DialogTitle>
            <DialogDescription>
              {t(
                `Delete "${deletingTask?.title}" permanently?`,
                `هل تريد حذف "${deletingTask?.title}" نهائياً؟`,
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">{t('Cancel', 'إلغاء')}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (!deletingTask) {
                  return;
                }
                const ok = await deleteTask(deletingTask.id);
                if (ok) {
                  setDeletingTask(null);
                }
              }}
            >
              {t('Delete', 'حذف')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
