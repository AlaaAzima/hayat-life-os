import { useState } from 'react';
import { Bot, Check, Lock, Plus, Send, ShieldCheck, Wrench, X } from 'lucide-react';
import type { AiProviderType } from '@shared/ipc/contracts';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

const SUGGESTED_PROMPTS = [
  {
    en: 'What are my most important unfinished goals?',
    ar: 'ما هي أهم أهدافي غير المكتملة؟',
  },
  {
    en: 'Which life areas received the least attention?',
    ar: 'أي مجالات الحياة حصلت على أقل اهتمام؟',
  },
  {
    en: 'Generate a realistic plan for next week',
    ar: 'اقترح خطة واقعية للأسبوع القادم',
  },
  {
    en: 'Create task: Review quarterly goals',
    ar: 'أنشئ مهمة: مراجعة الأهداف الربع سنوية',
  },
] as const;

export function AiAssistantView(): React.JSX.Element {
  const {
    ai,
    activeAiConversationId,
    language,
    busy,
    selectAiConversation,
    createAiConversation,
    sendAiMessage,
    approveAiAction,
    rejectAiAction,
    updateAiConfig,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const [prompt, setPrompt] = useState('');
  const [providerType, setProviderType] = useState<AiProviderType>(
    ai?.config.providerType ?? 'local_assistant',
  );
  const [baseUrl, setBaseUrl] = useState(ai?.config.baseUrl ?? 'https://api.openai.com/v1');
  const [model, setModel] = useState(ai?.config.model ?? 'hayat-local-v1');
  const [apiKey, setApiKey] = useState('');
  const [allowExternal, setAllowExternal] = useState(ai?.config.allowExternalCalls ?? false);

  async function handleSend(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      return;
    }
    const ok = await sendAiMessage(trimmed);
    if (ok) {
      setPrompt('');
    }
  }

  async function handleSaveConfig(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await updateAiConfig({
      providerType,
      baseUrl: providerType === 'openai_compatible' ? baseUrl : null,
      model,
      ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
      allowExternalCalls: providerType === 'openai_compatible' ? allowExternal : false,
    });
    if (ok) {
      setApiKey('');
    }
  }

  const pendingActions = ai?.actions.filter((a) => a.approvalStatus === 'pending') ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('AI Life Assistant & MCP', 'المساعد الذكي وبروتوكول MCP')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Reason over your real HAYAT data through authorized MCP tools with explicit approval for every write.',
              'يحلل بياناتك الحقيقية في حياة عبر أدوات MCP المصرّح بها مع موافقة صريحة منك قبل أي تعديل.',
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={ai?.config.providerType === 'local_assistant' ? 'success' : 'primary'}>
            {ai?.config.providerType === 'local_assistant'
              ? t('Offline Local AI', 'ذكاء محلي بدون إنترنت')
              : t('External Provider', 'مزود خارجي')}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void createAiConversation()}
          >
            <Plus className="h-4 w-4" />
            {t('New Session', 'جلسة جديدة')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  {t('Assistant Conversation', 'محادثة المساعد')}
                </CardTitle>
                <CardDescription>
                  {t(
                    'Facts retrieved from MCP tools are separated from assumptions and recommendations.',
                    'يتم فصل الحقائق المستخرجة عبر أدوات MCP بوضوح عن الافتراضات والتوصيات.',
                  )}
                </CardDescription>
              </div>
              {ai && ai.conversations.length > 0 ? (
                <Select
                  aria-label={t('Select AI conversation', 'اختر محادثة المساعد')}
                  value={activeAiConversationId ?? ''}
                  onChange={(e) => void selectAiConversation(e.target.value)}
                  className="w-56"
                >
                  {ai.conversations.map((conv) => (
                    <option key={conv.id} value={conv.id}>
                      {conv.title}
                    </option>
                  ))}
                </Select>
              ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((sample) => (
                  <Button
                    key={sample.en}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void sendAiMessage(sample.en)}
                  >
                    {t(sample.en, sample.ar)}
                  </Button>
                ))}
              </div>

              <div className="flex max-h-[380px] flex-col gap-3 overflow-y-auto rounded-lg border bg-background/40 p-4">
                {!ai || ai.messages.length === 0 ? (
                  <EmptyState
                    title={t(
                      'Start an AI planning or analysis session',
                      'ابدأ جلسة تخطيط أو تحليل ذكي',
                    )}
                    description={t(
                      'Ask about unfinished goals, overdue tasks, life-area balance, or request a task/plan proposal.',
                      'اسأل عن أهدافك غير المكتملة، أو المهام المتأخرة، أو توازن مجالات حياتك، أو اطلب اقتراح مهمة أو خطة.',
                    )}
                  />
                ) : (
                  ai.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={
                        msg.role === 'user'
                          ? 'ms-8 rounded-lg bg-primary/15 p-3 text-sm'
                          : 'me-4 rounded-lg border bg-card p-3 text-sm'
                      }
                    >
                      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-semibold uppercase">
                          {labelValue(language, msg.role)}
                        </span>
                        <span>{msg.createdAt.slice(11, 16)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.facts.length > 0 ? (
                        <div className="mt-2 rounded border bg-background/60 p-2 text-xs">
                          <strong className="text-success">
                            {t('Verified Facts:', 'حقائق موثّقة:')}
                          </strong>
                          <ul className="mt-1 list-disc ps-4 text-muted-foreground">
                            {msg.facts.map((fact, idx) => (
                              <li key={idx}>{fact}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {msg.assumptions.length > 0 ? (
                        <div className="mt-2 rounded border bg-background/60 p-2 text-xs">
                          <strong className="text-warning">
                            {t('Assumptions & Notes:', 'افتراضات وملاحظات:')}
                          </strong>
                          <ul className="mt-1 list-disc ps-4 text-muted-foreground">
                            {msg.assumptions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => void handleSend(e)}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Textarea
                  aria-label={t('Ask HAYAT AI Assistant', 'اسأل مساعد حياة الذكي')}
                  placeholder={t(
                    "Ask about your goals, workload, or type 'Create task: ...' or 'Plan my week'",
                    'اسأل عن أهدافك أو ضغط عملك، أو اطلب إنشاء مهمة أو تخطيط أسبوعك...',
                  )}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[60px] flex-1"
                />
                <Button type="submit" disabled={busy || !prompt.trim()} className="self-end">
                  <Send className="h-4 w-4" />
                  {t('Send', 'إرسال')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                {t('Action Proposals', 'مقترحات الإجراءات')} ({pendingActions.length}{' '}
                {t('pending', 'قيد الانتظار')})
              </CardTitle>
              <CardDescription>
                {t(
                  'Write operations never execute automatically; approve or reject each MCP tool call.',
                  'لا يتم تنفيذ أي تعديل تلقائياً؛ وافق أو ارفض كل أداة MCP قبل تنفيذها.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {!ai || ai.actions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t('No AI action proposals yet.', 'لا توجد مقترحات إجراءات ذكية بعد.')}
                </p>
              ) : (
                ai.actions.map((action) => (
                  <div
                    key={action.id}
                    className="flex flex-col gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">{action.summary}</span>
                      <div className="flex gap-1.5">
                        <Badge variant="outline">{action.toolName}</Badge>
                        <Badge variant="outline">
                          {labelValue(language, action.permissionTier)}
                        </Badge>
                        <Badge
                          variant={
                            action.approvalStatus === 'approved'
                              ? 'success'
                              : action.approvalStatus === 'rejected'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {labelValue(language, action.approvalStatus)}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{action.reasoning}</p>
                    <pre className="overflow-x-auto rounded bg-muted p-2 text-[11px]">
                      {JSON.stringify(action.payload, null, 2)}
                    </pre>
                    {action.errorMessage ? (
                      <Alert variant="destructive">{action.errorMessage}</Alert>
                    ) : null}
                    {action.approvalStatus === 'pending' ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void rejectAiAction(action.id)}
                        >
                          <X className="h-3.5 w-3.5" />
                          {t('Reject', 'رفض')}
                        </Button>
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => void approveAiAction(action.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {t('Approve & Execute', 'موافقة وتنفيذ')}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                {t('AI Provider & Privacy', 'مزود الذكاء الاصطناعي والخصوصية')}
              </CardTitle>
              <CardDescription>
                {t(
                  'Local-first by default. External API keys are encrypted in OS secure storage (`safeStorage`).',
                  'يعمل محلياً افتراضياً. وتُحفظ مفاتيح المزود الخارجي مشفّرة في مخزن النظام الآمن (`safeStorage`).',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSaveConfig(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="ai-provider-type" className="text-xs font-medium">
                    {t('Provider Mode', 'وضع المزود')}
                  </label>
                  <Select
                    id="ai-provider-type"
                    value={providerType}
                    onChange={(e) => {
                      const next = e.target.value as AiProviderType;
                      setProviderType(next);
                      setModel(next === 'local_assistant' ? 'hayat-local-v1' : 'gpt-4o-mini');
                    }}
                  >
                    <option value="local_assistant">
                      {t('Local Assistant (Offline)', 'المساعد المحلي (بدون إنترنت)')}
                    </option>
                    <option value="openai_compatible">
                      {t('External OpenAI-Compatible', 'مزود خارجي متوافق مع OpenAI')}
                    </option>
                  </Select>
                </div>

                {providerType === 'openai_compatible' ? (
                  <>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-base-url" className="text-xs font-medium">
                        {t('Provider Base URL', 'رابط الخادم (Base URL)')}
                      </label>
                      <Input
                        id="ai-base-url"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-model" className="text-xs font-medium">
                        {t('Model Name', 'اسم النموذج')}
                      </label>
                      <Input
                        id="ai-model"
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-api-key" className="text-xs font-medium">
                        {t('API Key', 'مفتاح API')} (
                        {ai?.config.hasApiKey
                          ? t('Stored securely', 'محفوظ بأمان')
                          : t('Not set', 'غير مُعيّن')}
                        )
                      </label>
                      <Input
                        id="ai-api-key"
                        type="password"
                        placeholder={
                          ai?.config.hasApiKey
                            ? t(
                                'Leave blank to keep stored key',
                                'اتركه فارغاً للإبقاء على المفتاح المحفوظ',
                              )
                            : 'sk-...'
                        }
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                      />
                    </div>
                    <label className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={allowExternal}
                        onChange={(e) => setAllowExternal(e.target.checked)}
                      />
                      <span>
                        {t(
                          'I consent to sending authorized task/goal summaries (never private journals) to this provider.',
                          'أوافق على إرسال ملخصات المهام والأهداف المصرّح بها (دون اليوميات الخاصة مطلقاً) إلى هذا المزود.',
                        )}
                      </span>
                    </label>
                  </>
                ) : null}

                <Button type="submit" variant="outline" disabled={busy}>
                  {t('Save provider settings', 'حفظ إعدادات المزود')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                {t('MCP Tool Registry', 'سجل أدوات MCP')} ({ai?.mcpTools.length ?? 0})
              </CardTitle>
              <CardDescription>
                {t(
                  'Tools hosted in the Electron main process over application services.',
                  'أدوات تعمل داخل العملية الرئيسية للتطبيق وتمر حصراً عبر خدمات التطبيق.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex max-h-56 flex-col gap-2 overflow-y-auto text-xs">
              {ai?.mcpTools.map((tool) => (
                <div key={tool.name} className="rounded border p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{tool.name}</span>
                    <Badge variant="outline">{labelValue(language, tool.permissionTier)}</Badge>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">{tool.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('AI & MCP Audit Log', 'سجل تدقيق المساعد وMCP')}</CardTitle>
              <CardDescription>
                {t(
                  'Every approved, rejected, or failed AI/MCP action.',
                  'كل إجراء تم قبوله أو رفضه أو فشل عبر المساعد وMCP.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex max-h-56 flex-col gap-2 overflow-y-auto text-xs">
              {!ai || ai.auditLogs.length === 0 ? (
                <p className="text-muted-foreground">
                  {t('No audit events recorded yet.', 'لم تُسجّل أحداث تدقيق بعد.')}
                </p>
              ) : (
                ai.auditLogs.map((log) => (
                  <div key={log.id} className="rounded border p-2">
                    <div className="flex justify-between font-medium">
                      <span>{log.action}</span>
                      <span className="text-muted-foreground">{log.createdAt.slice(11, 19)}</span>
                    </div>
                    <p className="text-muted-foreground">
                      {t('Actor:', 'المنفّذ:')} {log.actor}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
