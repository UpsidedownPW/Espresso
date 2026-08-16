import { memo, useState } from 'react'
import { motion } from 'framer-motion'
import type { NodeProps } from '@xyflow/react'
import { ChevronDown, ChevronUp, Ban, Clock, Columns2, Hash, Image as ImageIcon, Maximize2 } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeDefinition } from '@/data/node-registry'
import { getNodeColor } from '@/lib/node-colors'
import { getIcon } from '@/lib/icon-registry'
import { NODE_STATUS_META } from '@/lib/node-status'
import { resolveWiredImage, resolveWiredText } from '@/lib/resolve-wired-input'
import { PortHandle } from './PortHandle'
import { PropertyControl } from './PropertyControl'
import { FloatingPanel } from './FloatingPanel'
import { AudioSpeakControl } from './AudioSpeakControl'
import { GeminiRunner } from './GeminiRunner'
import { TextLlmRunner } from './TextLlmRunner'
import { GptImageRunner } from './GptImageRunner'
import { ImageCompareViewer } from './ImageCompareViewer'
import type { WorkflowNodeData } from '@/types/workflow'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const DEFAULT_PREVIEW_SIZE = { width: 820, height: 760 }

function DataNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as WorkflowNodeData
  const setNodePropertyValue = useWorkflowStore((s) => s.setNodePropertyValue)
  const toggleNodeCollapsed = useWorkflowStore((s) => s.toggleNodeCollapsed)
  // Only needed to resolve live image previews for wired input ports below —
  // subscribing here means every dataNode re-renders on any graph change,
  // which is fine at this app's scale but wouldn't scale to huge graphs.
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)

  const [expandedPort, setExpandedPort] = useState<string | null>(null)
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 })
  const [previewSize, setPreviewSize] = useState(DEFAULT_PREVIEW_SIZE)

  const [compareOpen, setCompareOpen] = useState(false)
  const [comparePos, setComparePos] = useState({ x: 0, y: 0 })
  const [compareSize, setCompareSize] = useState(DEFAULT_PREVIEW_SIZE)

  const def = getNodeDefinition(d.definitionId)
  if (!def) {
    return (
      <div className="rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-xs text-destructive">
        Unknown node: {d.definitionId}
      </div>
    )
  }

  const imagePreviews = def.inputs
    .filter((port) => port.type === 'image')
    .map((port) => ({ port, image: resolveWiredImage(id, port.name, nodes, edges) }))
    .filter((entry): entry is { port: (typeof def.inputs)[number]; image: NonNullable<ReturnType<typeof resolveWiredImage>> } =>
      entry.image !== null,
    )

  const textPreviews = def.inputs
    .filter((port) => port.type === 'text' || port.type === 'prompt')
    .map((port) => ({ port, text: resolveWiredText(id, port.name, nodes, edges) }))
    .filter((entry): entry is { port: (typeof def.inputs)[number]; text: string } => entry.text !== null)

  // Real (non-mocked) TTS for any node with an audio output — see AudioSpeakControl.
  const audioOutputPort = def.outputs.find((p) => p.type === 'audio')
  const audioPromptPort = def.inputs.find((p) => p.type === 'text')
  const wiredAudioPrompt =
    audioOutputPort && audioPromptPort
      ? resolveWiredText(id, audioPromptPort.name, nodes, edges)
      : null

  // Real Gemini API calls (text + vision) — see GeminiRunner.
  const geminiDefId = def.id === 'gemini' || def.id === 'vision' ? def.id : null

  // Real Claude/GPT API calls — see TextLlmRunner.
  const textLlmProvider = def.id === 'claude' || def.id === 'gpt' ? def.id : null

  // Real OpenAI image generation — see GptImageRunner.
  const isGptImage = def.id === 'gpt-image'

  function openPreview(portName: string) {
    setPreviewSize(DEFAULT_PREVIEW_SIZE)
    setPreviewPos({ x: Math.max(40, window.innerWidth / 2 - DEFAULT_PREVIEW_SIZE.width / 2), y: 60 })
    setExpandedPort(portName)
  }

  const expandedImage = imagePreviews.find((p) => p.port.name === expandedPort)?.image

  // Real slider/side-by-side compare viewer — see ImageCompareViewer.
  const isImageCompare = def.id === 'image-compare'
  const compareImageA = imagePreviews.find((p) => p.port.name === 'Image A')?.image ?? null
  const compareImageB = imagePreviews.find((p) => p.port.name === 'Image B')?.image ?? null
  const compareMode = typeof d.values?.mode === 'string' ? d.values.mode : 'slider'

  function openCompare() {
    setCompareSize(DEFAULT_PREVIEW_SIZE)
    setComparePos({ x: Math.max(40, window.innerWidth / 2 - DEFAULT_PREVIEW_SIZE.width / 2), y: 60 })
    setCompareOpen(true)
  }

  const color = getNodeColor(d.color ?? def.color)
  const Icon = getIcon(d.icon ?? def.icon)
  const statusMeta = NODE_STATUS_META[d.status] ?? NODE_STATUS_META.ready
  const StatusIcon = statusMeta.icon
  const collapsed = Boolean(d.collapsed)
  const disabled = Boolean(d.disabled)
  const name = d.name ?? def.name

  return (
    <>
    <motion.div
      initial={false}
      whileHover={{ y: -1 }}
      className={cn(
        'w-[260px] rounded-xl border bg-card text-card-foreground shadow-sm transition-shadow',
        selected ? 'border-transparent shadow-lg' : 'border-border/80 hover:shadow-md',
        disabled && 'opacity-50 saturate-50',
      )}
      style={
        selected
          ? { boxShadow: `0 0 0 2px ${color}, 0 0 16px 2px color-mix(in oklab, ${color} 45%, transparent)` }
          : undefined
      }
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 rounded-t-xl border-b border-border/60 px-3 py-2"
        style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}
        onDoubleClick={() => toggleNodeCollapsed(id)}
      >
        <div
          className="flex size-5 shrink-0 items-center justify-center rounded-md"
          style={{ background: `color-mix(in oklab, ${color} 30%, transparent)` }}
        >
          <Icon className="size-3" style={{ color }} />
        </div>
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
          {name}
        </span>
        {disabled && <Ban className="size-3 text-muted-foreground" />}
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <StatusIcon
              className={cn('size-3.5', statusMeta.spin && 'animate-spin')}
              style={{ color: statusMeta.color }}
            />
          </TooltipTrigger>
          <TooltipContent side="top">{statusMeta.label}</TooltipContent>
        </Tooltip>
        <button
          type="button"
          className="nodrag text-muted-foreground hover:text-foreground"
          onClick={() => toggleNodeCollapsed(id)}
        >
          {collapsed ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronUp className="size-3.5" />
          )}
        </button>
      </div>

      {!collapsed && (
        <>
          {def.description && (
            <p className="border-b border-border/40 px-3 py-1.5 text-[10px] leading-snug text-muted-foreground">
              {def.description}
            </p>
          )}

          {/* Ports */}
          {(def.inputs.length > 0 || def.outputs.length > 0) && (
            <div className="flex justify-between border-b border-border/40 py-1">
              <div className="flex-1">
                {def.inputs.map((port) => (
                  <PortHandle key={port.name} port={port} direction="input" />
                ))}
              </div>
              <div className="flex-1">
                {def.outputs.map((port) => (
                  <PortHandle key={port.name} port={port} direction="output" />
                ))}
              </div>
            </div>
          )}

          {/* Live previews for wired image inputs */}
          {imagePreviews.length > 0 && (
            <div className="space-y-2 px-3 py-2.5">
              {imagePreviews.map(({ port, image }) => (
                <button
                  key={port.name}
                  type="button"
                  onClick={() => openPreview(port.name)}
                  className="nodrag group relative block w-full overflow-hidden rounded-md border border-border/60"
                >
                  <img
                    src={image.dataUrl}
                    alt={image.name}
                    className="h-24 w-full object-cover"
                  />
                  <span className="block truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                    {def.inputs.filter((p) => p.type === 'image').length > 1
                      ? `${port.name}: ${image.name}`
                      : image.name}
                  </span>
                  <span className="absolute right-1 top-1 rounded bg-background/80 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="size-3" />
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Open the real slider/side-by-side compare viewer */}
          {isImageCompare && (
            <div className="px-3 pb-2.5">
              <button
                type="button"
                disabled={!compareImageA || !compareImageB}
                onClick={openCompare}
                className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Columns2 className="size-3" />
                {compareImageA && compareImageB ? 'Open Compare' : 'Wire both images to compare'}
              </button>
            </div>
          )}

          {/* Live previews for wired text/prompt inputs */}
          {textPreviews.length > 0 && (
            <div className="space-y-1 px-3 py-2.5">
              <div className="space-y-1 rounded-md border border-border/60 bg-muted/30 p-1.5 text-[10px] text-muted-foreground">
                {textPreviews.map(({ port, text }) => (
                  <p key={port.name} className="line-clamp-3">
                    {def.inputs.filter((p) => p.type === 'text' || p.type === 'prompt').length > 1 && (
                      <span className="text-foreground/70">{port.name}: </span>
                    )}
                    {text}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Properties */}
          {def.properties.length > 0 && (
            <div className="space-y-2.5 px-3 py-2.5">
              {def.properties.map((prop) => (
                <PropertyControl
                  key={prop.key}
                  property={prop}
                  value={d.values?.[prop.key]}
                  onChange={(value) => setNodePropertyValue(id, prop.key, value)}
                />
              ))}
            </div>
          )}

          {/* Real text-to-speech for audio-output nodes */}
          {audioOutputPort && (
            <div className="px-3 py-2.5">
              <AudioSpeakControl
                text={wiredAudioPrompt}
                voice={typeof d.values?.voice === 'string' ? d.values.voice : undefined}
              />
            </div>
          )}

          {/* Real Gemini API calls (text + vision) */}
          {geminiDefId && (
            <div className="px-3 py-2.5">
              <GeminiRunner nodeId={id} defId={geminiDefId} />
            </div>
          )}

          {/* Real Claude/GPT API calls */}
          {textLlmProvider && (
            <div className="px-3 py-2.5">
              <TextLlmRunner nodeId={id} provider={textLlmProvider} />
            </div>
          )}

          {/* Real OpenAI image generation */}
          {isGptImage && (
            <div className="px-3 py-2.5">
              <GptImageRunner nodeId={id} />
            </div>
          )}

          {/* Footer / runtime stats */}
          {d.runtime &&
            (d.runtime.elapsedMs || d.runtime.tokens || d.runtime.images) && (
              <div className="flex items-center gap-3 rounded-b-xl border-t border-border/40 bg-muted/30 px-3 py-1.5 text-[10px] text-muted-foreground">
                {d.runtime.elapsedMs != null && (
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {(d.runtime.elapsedMs / 1000).toFixed(1)}s
                  </span>
                )}
                {d.runtime.tokens != null && (
                  <span className="flex items-center gap-1">
                    <Hash className="size-3" />
                    {d.runtime.tokens} tok
                  </span>
                )}
                {d.runtime.images != null && (
                  <span className="flex items-center gap-1">
                    <ImageIcon className="size-3" />
                    {d.runtime.images} img
                  </span>
                )}
              </div>
            )}
        </>
      )}
    </motion.div>
    {expandedImage && (
      <FloatingPanel
        title={expandedImage.name}
        position={previewPos}
        size={previewSize}
        onPositionChange={setPreviewPos}
        onSizeChange={setPreviewSize}
        onClose={() => setExpandedPort(null)}
        minWidth={240}
        minHeight={200}
      >
        <div className="flex size-full items-center justify-center bg-black/20 p-2">
          <img
            src={expandedImage.dataUrl}
            alt={expandedImage.name}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      </FloatingPanel>
    )}
    {compareOpen && compareImageA && compareImageB && (
      <FloatingPanel
        title="Compare"
        position={comparePos}
        size={compareSize}
        onPositionChange={setComparePos}
        onSizeChange={setCompareSize}
        onClose={() => setCompareOpen(false)}
        minWidth={360}
        minHeight={280}
      >
        <ImageCompareViewer imageA={compareImageA} imageB={compareImageB} mode={compareMode} />
      </FloatingPanel>
    )}
    </>
  )
}

export const DataNode = memo(DataNodeComponent)
