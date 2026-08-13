import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveWiredImage, resolveWiredText } from '@/lib/resolve-wired-input'
import type { WorkflowNodeData } from '@/types/workflow'

const MODEL = 'gpt-image-1'

function sizeForAspectRatio(ratio: string | undefined): string {
  switch (ratio) {
    case '2:3':
      return '1024x1536'
    case '3:2':
    case '16:9':
      return '1536x1024'
    default:
      return '1024x1024'
  }
}

interface GptImageRunnerProps {
  nodeId: string
}

/** Real (not mocked) calls to OpenAI's Images API. Uses /v1/images/edits
 * when a Reference Image is wired (image-to-image), otherwise
 * /v1/images/generations (text-to-image) — same pattern as Gemini's
 * Reference Image input. Seed and Creativity have no equivalent in
 * OpenAI's image API, so they're left unused rather than faked. */
export function GptImageRunner({ nodeId }: GptImageRunnerProps) {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const openaiApiKey = useSettingsStore((s) => s.openaiApiKey)
  const [running, setRunning] = useState(false)

  const node = nodes.find((n) => n.id === nodeId)
  if (!node) return null
  const d = node.data as WorkflowNodeData
  const responseImage = typeof d.llmResponseImage === 'string' ? d.llmResponseImage : undefined
  const errorText = typeof d.llmError === 'string' ? d.llmError : undefined

  async function handleRun() {
    if (!openaiApiKey) {
      updateNodeData(nodeId, {
        status: 'error',
        llmError: 'Set an OpenAI API key first (key icon in the toolbar).',
      })
      return
    }
    const prompt =
      resolveWiredText(nodeId, 'Prompt', nodes, edges) ??
      (typeof d.values?.prompt === 'string' ? d.values.prompt : '')
    if (!prompt) {
      updateNodeData(nodeId, {
        status: 'warning',
        llmError: 'Wire a Prompt or set the Prompt property before running.',
      })
      return
    }
    const size = sizeForAspectRatio(
      typeof d.values?.aspectRatio === 'string' ? d.values.aspectRatio : undefined,
    )
    const referenceImage = resolveWiredImage(nodeId, 'Reference Image', nodes, edges)

    setRunning(true)
    updateNodeData(nodeId, { status: 'running', llmError: undefined })
    try {
      let res: Response
      if (referenceImage) {
        const blob = await (await fetch(referenceImage.dataUrl)).blob()
        const form = new FormData()
        form.append('model', MODEL)
        form.append('prompt', prompt)
        form.append('size', size)
        form.append('image', blob, referenceImage.name || 'reference.png')
        res = await fetch('https://api.openai.com/v1/images/edits', {
          method: 'POST',
          headers: { Authorization: `Bearer ${openaiApiKey}` },
          body: form,
        })
      } else {
        res = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiApiKey}`,
          },
          body: JSON.stringify({ model: MODEL, prompt, size, n: 1 }),
        })
      }
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error?.message || `Request failed (${res.status})`)
      }
      const b64 = json?.data?.[0]?.b64_json
      if (!b64) {
        throw new Error('OpenAI returned no image data.')
      }
      updateNodeData(nodeId, {
        status: 'success',
        llmResponseImage: `data:image/png;base64,${b64}`,
        llmError: undefined,
      })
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
      {responseImage && (
        <img
          src={responseImage}
          alt="GPT Image generated"
          className="w-full rounded-md border border-border/60 object-cover"
        />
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
        {running ? 'Running…' : responseImage ? 'Run again' : 'Run'}
      </button>
    </div>
  )
}
