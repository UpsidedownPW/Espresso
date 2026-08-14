import { memo, useState } from 'react'
import { motion } from 'framer-motion'
import type { NodeProps } from '@xyflow/react'
import { PencilRuler } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeDefinition } from '@/data/node-registry'
import { getNodeColor } from '@/lib/node-colors'
import { getIcon } from '@/lib/icon-registry'
import { NODE_STATUS_META } from '@/lib/node-status'
import { resolveWiredImage } from '@/lib/resolve-wired-input'
import { PortHandle } from './PortHandle'
import { FloatingPanel } from './FloatingPanel'
import { ImageMarkupEditor } from './ImageMarkupEditor'
import type { WorkflowNodeData } from '@/types/workflow'
import { cn } from '@/lib/utils'

const DEFAULT_PANEL_SIZE = { width: 920, height: 720 }

function ImageMarkupNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as WorkflowNodeData
  const def = getNodeDefinition('image-markup')
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)

  const [open, setOpen] = useState(false)
  const [panelPos, setPanelPos] = useState({ x: 0, y: 0 })
  const [panelSize, setPanelSize] = useState(DEFAULT_PANEL_SIZE)

  const wiredImage = resolveWiredImage(id, 'Image', nodes, edges)
  const annotatedImage =
    typeof d.markupAnnotatedImage === 'string' ? d.markupAnnotatedImage : undefined
  const notes = typeof d.markupNotes === 'string' ? d.markupNotes : undefined

  function openPanel() {
    setPanelPos({ x: Math.max(40, window.innerWidth / 2 - panelSize.width / 2), y: 50 })
    setOpen(true)
  }

  if (!def) return null

  const color = getNodeColor(d.color ?? def.color)
  const Icon = getIcon(d.icon ?? def.icon)
  const statusMeta = NODE_STATUS_META[d.status] ?? NODE_STATUS_META.ready
  const StatusIcon = statusMeta.icon

  return (
    <>
      <motion.div
        initial={false}
        whileHover={{ y: -1 }}
        className={cn(
          'w-[260px] rounded-xl border bg-card text-card-foreground shadow-sm transition-shadow',
          selected ? 'border-transparent shadow-lg' : 'border-border/80 hover:shadow-md',
        )}
        style={
          selected
            ? { boxShadow: `0 0 0 2px ${color}, 0 0 16px 2px color-mix(in oklab, ${color} 45%, transparent)` }
            : undefined
        }
      >
        <div
          className="flex items-center gap-2 rounded-t-xl border-b border-border/60 px-3 py-2"
          style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}
        >
          <div
            className="flex size-5 shrink-0 items-center justify-center rounded-md"
            style={{ background: `color-mix(in oklab, ${color} 30%, transparent)` }}
          >
            <Icon className="size-3" style={{ color }} />
          </div>
          <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
            {d.name ?? def.name}
          </span>
          <StatusIcon
            className={cn('size-3.5', statusMeta.spin && 'animate-spin')}
            style={{ color: statusMeta.color }}
          />
        </div>

        <p className="border-b border-border/40 px-3 py-1.5 text-[10px] leading-snug text-muted-foreground">
          Draw shapes, freehand marks, and notes on the wired image.
        </p>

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

        <div className="space-y-2 px-3 py-2.5">
          {wiredImage ? (
            <div className="block w-full overflow-hidden rounded-md border border-border/60">
              <img
                src={wiredImage.dataUrl}
                alt={wiredImage.name}
                className="h-24 w-full object-cover"
              />
              <span className="block truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                {wiredImage.name}
              </span>
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
              No image wired in yet — connect a Load Image node to the Image input.
            </p>
          )}

          {annotatedImage && (
            <div className="block w-full overflow-hidden rounded-md border border-border/60">
              <img
                src={annotatedImage}
                alt="Markup result"
                className="h-24 w-full object-cover"
              />
              <span className="block truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                Last markup
              </span>
            </div>
          )}

          {notes && (
            <p className="line-clamp-2 rounded-md border border-border/60 bg-muted/30 p-1.5 text-[10px] text-muted-foreground">
              {notes}
            </p>
          )}

          <button
            type="button"
            onClick={openPanel}
            disabled={!wiredImage}
            className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PencilRuler className="size-3" />
            Open Editor
          </button>
        </div>
      </motion.div>

      {open && wiredImage && (
        <FloatingPanel
          title="Image Markup"
          position={panelPos}
          size={panelSize}
          onPositionChange={setPanelPos}
          onSizeChange={setPanelSize}
          onClose={() => setOpen(false)}
          minWidth={640}
          minHeight={480}
        >
          <ImageMarkupEditor
            nodeId={id}
            sourceImage={wiredImage}
            initialNotes={notes}
            onClose={() => setOpen(false)}
          />
        </FloatingPanel>
      )}
    </>
  )
}

export const ImageMarkupNode = memo(ImageMarkupNodeComponent)
