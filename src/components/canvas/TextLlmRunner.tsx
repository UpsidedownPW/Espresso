import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveWiredText } from '@/lib/resolve-wired-input'
import type { WorkflowNodeData } from '@/types/workflow'

interface TextLlmRunnerProps {
  nodeId: string
  provider: 'claude' | 'gpt'
}

const PROVIDER_LABEL: Record<TextLlmRunnerProps['provider'], string> = {
  claude: 'Claude',
  gpt: 'GPT',
}

/** Real (not mocked) calls to Anthropic's Messages API and OpenAI's Chat
 * Completions API — both require a paid key (unlike Gemini's free tier),
 * which is exactly why these are per-browser: whoever's running this app
 * locally plugs in whichever provider key they personally have.
 *
 * Anthropic's API blocks browser-origin requests by default; the
 * `anthropic-dangerous-direct-browser-access` header is Anthropic's own
 * documented opt-out for local/dev tooling like this, not a workaround —
 * it still puts the key in this browser's network requests, same tradeoff
 * as every other key here. */
export function TextLlmRunner({ nodeId, provider }: TextLlmRunnerProps) {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const anthropicApiKey = useSettingsStore((s) => s.anthropicApiKey)
  const openaiApiKey = useSettingsStore((s) => s.openaiApiKey)
  const [running, setRunning] = useState(false)

  const node = nodes.find((n) => n.id === nodeId)
  if (!node) return null
  const d = node.data as WorkflowNodeData
  const responseText = typeof d.llmResponseText === 'string' ? d.llmResponseText : undefined
  const errorText = typeof d.llmError === 'string' ? d.llmError : undefined

  const label = PROVIDER_LABEL[provider]
  const apiKey = provider === 'claude' ? anthropicApiKey : openaiApiKey

  async function handleRun() {
    if (!apiKey) {
      updateNodeData(nodeId, {
        status: 'error',
        llmError: `Set an ${provider === 'claude' ? 'Anthropic' : 'OpenAI'} API key first (key icon in the toolbar).`,
      })
      return
    }
    const prompt = resolveWiredText(nodeId, 'Prompt', nodes, edges)
    if (!prompt) {
      updateNodeData(nodeId, { status: 'warning', llmError: 'Wire a Prompt input before running.' })
      return
    }
    const systemPrompt =
      resolveWiredText(nodeId, 'System Prompt', nodes, edges) ??
      (provider === 'claude' && typeof d.values?.systemPrompt === 'string' && d.values.systemPrompt
        ? d.values.systemPrompt
        : undefined)
    const model =
      typeof d.values?.model === 'string' ? d.values.model : provider === 'claude' ? 'claude-sonnet-5' : 'gpt-5'
    const temperature = typeof d.values?.temperature === 'number' ? d.values.temperature : 0.7
    const maxTokens =
      typeof d.values?.maxTokens === 'number' ? d.values.maxTokens : provider === 'claude' ? 4096 : 2048

    setRunning(true)
    updateNodeData(nodeId, { status: 'running', llmError: undefined })
    try {
      let text: string

      if (provider === 'claude') {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            temperature,
            ...(systemPrompt ? { system: systemPrompt } : {}),
            messages: [{ role: 'user', content: prompt }],
          }),
        })
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.error?.message || `Request failed (${res.status})`)
        }
        text = (json?.content ?? [])
          .map((p: { text?: string }) => p.text ?? '')
          .join('')
      } else {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature,
            max_tokens: maxTokens,
            messages: [
              ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
              { role: 'user', content: prompt },
            ],
          }),
        })
        const json = await res.json()
        if (!res.ok) {
          throw new Error(json?.error?.message || `Request failed (${res.status})`)
        }
        text = json?.choices?.[0]?.message?.content ?? ''
      }

      if (!text) {
        throw new Error(`${label} returned no content.`)
      }
      updateNodeData(nodeId, { status: 'success', llmResponseText: text, llmError: undefined })
    } catch (err) {
      updateNodeData(nodeId, {
        status: 'error',
        llmError: err instanceof Error ? err.message : 'Request failed',
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-2">
      {responseText && (
        <div className="max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-border/60 bg-muted/30 p-1.5 text-[10px] leading-snug text-muted-foreground">
          {responseText}
        </div>
      )}
      {errorText && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1.5 text-[10px] text-destructive">
          {errorText}
        </p>
      )}
      <button
        type="button"
        onClick={handleRun}
        disabled={running}
        className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        {running ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />}
        {running ? 'Running…' : responseText ? 'Run again' : 'Run'}
      </button>
    </div>
  )
}
