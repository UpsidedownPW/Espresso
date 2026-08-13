import { useState } from 'react'
import { Loader2, Sparkles } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveWiredImage, resolveWiredText } from '@/lib/resolve-wired-input'
import type { WorkflowNodeData } from '@/types/workflow'

const DEFAULT_MODEL = 'gemini-flash-latest'

interface GeminiRunnerProps {
  nodeId: string
  defId: 'gemini' | 'vision'
}

// Gemini's REST JSON uses camelCase (inlineData/mimeType), unlike the
// snake_case shown in some proto/SDK docs.
interface GeminiPart {
  text?: string
  inlineData?: { mimeType: string; data: string }
}

function toInlineDataPart(dataUrl: string): GeminiPart {
  const match = dataUrl.match(/^data:(.+);base64,(.*)$/)
  return { inlineData: { mimeType: match?.[1] ?? 'image/png', data: match?.[2] ?? '' } }
}

/** Real (not mocked) calls to Google's Generative Language API — the only
 * genuinely free-tier LLM in the catalog. Handles the text-only 'gemini'
 * node (optionally with an image-generation model, e.g. "Nano Banana", and
 * an optional wired Reference Image for image-to-image edits) and the
 * multimodal 'vision' node, since both hit the same generateContent
 * endpoint. */
export function GeminiRunner({ nodeId, defId }: GeminiRunnerProps) {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const apiKey = useSettingsStore((s) => s.geminiApiKey)
  const [running, setRunning] = useState(false)

  const node = nodes.find((n) => n.id === nodeId)
  if (!node) return null
  const d = node.data as WorkflowNodeData
  const responseText = typeof d.llmResponseText === 'string' ? d.llmResponseText : undefined
  const responseImage = typeof d.llmResponseImage === 'string' ? d.llmResponseImage : undefined
  const errorText = typeof d.llmError === 'string' ? d.llmError : undefined

  async function handleRun() {
    if (!apiKey) {
      updateNodeData(nodeId, {
        status: 'error',
        llmError: 'Set a Gemini API key first (key icon in the toolbar).',
      })
      return
    }

    let model: string
    let parts: GeminiPart[]
    let systemInstructionText: string | undefined
    let generationConfig: Record<string, unknown> | undefined

    if (defId === 'gemini') {
      const prompt = resolveWiredText(nodeId, 'Prompt', nodes, edges)
      if (!prompt) {
        updateNodeData(nodeId, { status: 'warning', llmError: 'Wire a Prompt input before running.' })
        return
      }
      systemInstructionText = resolveWiredText(nodeId, 'System Prompt', nodes, edges) ?? undefined
      model = typeof d.values?.model === 'string' ? d.values.model : DEFAULT_MODEL
      const isImageModel = model.includes('image')
      generationConfig = isImageModel
        ? { responseModalities: ['TEXT', 'IMAGE'] }
        : {
            temperature: typeof d.values?.temperature === 'number' ? d.values.temperature : 0.6,
            maxOutputTokens: typeof d.values?.maxTokens === 'number' ? d.values.maxTokens : 8192,
          }
      parts = [{ text: prompt }]
      const referenceImage = resolveWiredImage(nodeId, 'Reference Image', nodes, edges)
      if (referenceImage) {
        parts.push(toInlineDataPart(referenceImage.dataUrl))
      }
    } else {
      const image = resolveWiredImage(nodeId, 'Image', nodes, edges)
      if (!image) {
        updateNodeData(nodeId, { status: 'warning', llmError: 'Wire an Image input before running.' })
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
      model = DEFAULT_MODEL
      parts = [{ text: prompt }, toInlineDataPart(image.dataUrl)]
    }

    setRunning(true)
    updateNodeData(nodeId, { status: 'running', llmError: undefined })
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            ...(systemInstructionText
              ? { systemInstruction: { parts: [{ text: systemInstructionText }] } }
              : {}),
            ...(generationConfig ? { generationConfig } : {}),
          }),
        },
      )
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error?.message || `Request failed (${res.status})`)
      }
      const blockReason = json?.promptFeedback?.blockReason
      if (blockReason) {
        throw new Error(`Blocked by Gemini: ${blockReason}`)
      }
      const responseParts: GeminiPart[] = json?.candidates?.[0]?.content?.parts ?? []
      const text = responseParts.map((p) => p.text ?? '').join('')
      const imagePart = responseParts.find((p) => p.inlineData?.data)
      const image = imagePart?.inlineData
        ? `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`
        : undefined

      if (!text && !image) {
        throw new Error('Gemini returned no text or image content.')
      }

      updateNodeData(nodeId, {
        status: 'success',
        llmResponseText: text || undefined,
        llmResponseImage: image,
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
          alt="Gemini generated"
          className="w-full rounded-md border border-border/60 object-cover"
        />
      )}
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
        {running ? 'Running…' : responseText || responseImage ? 'Run again' : 'Run'}
      </button>
    </div>
  )
}
