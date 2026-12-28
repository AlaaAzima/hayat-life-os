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

const SUGGESTED_PROMPTS = [
  'What are my most important unfinished goals?',
  'Which life areas received the least attention?',
  'Generate a realistic plan for next week',
  'Create task: Review quarterly goals',
] as const;

export function AiAssistantView(): React.JSX.Element {
  const {
    ai,
    activeAiConversationId,
    busy,
    selectAiConversation,
    createAiConversation,
    sendAiMessage,
    approveAiAction,
    rejectAiAction,
    updateAiConfig,
  } = useHayatStore();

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">AI Life Assistant & MCP</h1>
          <p className="text-sm text-muted-foreground">
            Reason over your real HAYAT data through authorized MCP tools with explicit approval for
            every write.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={ai?.config.providerType === 'local_assistant' ? 'success' : 'primary'}>
            {ai?.config.providerType === 'local_assistant'
              ? 'Offline Local AI'
              : 'External Provider'}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void createAiConversation()}
          >
            <Plus className="h-4 w-4" />
            New Session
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
                  Assistant Conversation
                </CardTitle>
                <CardDescription>
                  Facts retrieved from MCP tools are separated from assumptions and recommendations.
                </CardDescription>
              </div>
              {ai && ai.conversations.length > 0 ? (
                <Select
                  aria-label="Select AI conversation"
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
                    key={sample}
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void sendAiMessage(sample)}
                  >
                    {sample}
                  </Button>
                ))}
              </div>

              <div className="flex max-h-[380px] flex-col gap-3 overflow-y-auto rounded-lg border bg-background/40 p-4">
                {!ai || ai.messages.length === 0 ? (
                  <EmptyState
                    title="Start an AI planning or analysis session"
                    description="Ask about unfinished goals, overdue tasks, life-area balance, or request a task/plan proposal."
                  />
                ) : (
                  ai.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={
                        msg.role === 'user'
                          ? 'ml-8 rounded-lg bg-primary/15 p-3 text-sm'
                          : 'mr-4 rounded-lg border bg-card p-3 text-sm'
                      }
                    >
                      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-semibold uppercase">{msg.role}</span>
                        <span>{msg.createdAt.slice(11, 16)}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.facts.length > 0 ? (
                        <div className="mt-2 rounded border bg-background/60 p-2 text-xs">
                          <strong className="text-success">Verified Facts:</strong>
                          <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                            {msg.facts.map((fact, idx) => (
                              <li key={idx}>{fact}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                      {msg.assumptions.length > 0 ? (
                        <div className="mt-2 rounded border bg-background/60 p-2 text-xs">
                          <strong className="text-warning">Assumptions & Notes:</strong>
                          <ul className="mt-1 list-disc pl-4 text-muted-foreground">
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
                  aria-label="Ask HAYAT AI Assistant"
                  placeholder="Ask about your goals, workload, or type 'Create task: ...' or 'Plan my week'"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[60px] flex-1"
                />
                <Button type="submit" disabled={busy || !prompt.trim()} className="self-end">
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Action Proposals ({pendingActions.length} pending)
              </CardTitle>
              <CardDescription>
                Write operations never execute automatically; approve or reject each MCP tool call.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {!ai || ai.actions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No AI action proposals yet.</p>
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
                        <Badge variant="outline">{action.permissionTier}</Badge>
                        <Badge
                          variant={
                            action.approvalStatus === 'approved'
                              ? 'success'
                              : action.approvalStatus === 'rejected'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {action.approvalStatus}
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
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() => void approveAiAction(action.id)}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve & Execute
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
                AI Provider & Privacy
              </CardTitle>
              <CardDescription>
                Local-first by default. External API keys are encrypted in OS secure storage
                (`safeStorage`).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleSaveConfig(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="ai-provider-type" className="text-xs font-medium">
                    Provider Mode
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
                    <option value="local_assistant">Local Assistant (Offline)</option>
                    <option value="openai_compatible">External OpenAI-Compatible</option>
                  </Select>
                </div>

                {providerType === 'openai_compatible' ? (
                  <>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-base-url" className="text-xs font-medium">
                        Provider Base URL
                      </label>
                      <Input
                        id="ai-base-url"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-model" className="text-xs font-medium">
                        Model Name
                      </label>
                      <Input
                        id="ai-model"
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="ai-api-key" className="text-xs font-medium">
                        API Key ({ai?.config.hasApiKey ? 'Stored securely' : 'Not set'})
                      </label>
                      <Input
                        id="ai-api-key"
                        type="password"
                        placeholder={
                          ai?.config.hasApiKey ? 'Leave blank to keep stored key' : 'sk-...'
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
                        I consent to sending authorized task/goal summaries (never private journals)
                        to this provider.
                      </span>
                    </label>
                  </>
                ) : null}

                <Button type="submit" variant="outline" disabled={busy}>
                  Save provider settings
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                MCP Tool Registry ({ai?.mcpTools.length ?? 0})
              </CardTitle>
              <CardDescription>
                Tools hosted in the Electron main process over application services.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex max-h-56 flex-col gap-2 overflow-y-auto text-xs">
              {ai?.mcpTools.map((tool) => (
                <div key={tool.name} className="rounded border p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{tool.name}</span>
                    <Badge variant="outline">{tool.permissionTier}</Badge>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">{tool.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI & MCP Audit Log</CardTitle>
              <CardDescription>Every approved, rejected, or failed AI/MCP action.</CardDescription>
            </CardHeader>
            <CardContent className="flex max-h-56 flex-col gap-2 overflow-y-auto text-xs">
              {!ai || ai.auditLogs.length === 0 ? (
                <p className="text-muted-foreground">No audit events recorded yet.</p>
              ) : (
                ai.auditLogs.map((log) => (
                  <div key={log.id} className="rounded border p-2">
                    <div className="flex justify-between font-medium">
                      <span>{log.action}</span>
                      <span className="text-muted-foreground">{log.createdAt.slice(11, 19)}</span>
                    </div>
                    <p className="text-muted-foreground">Actor: {log.actor}</p>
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
