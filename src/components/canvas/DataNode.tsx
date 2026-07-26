import { memo } from 'react'
import { motion } from 'framer-motion'
import type { NodeProps } from '@xyflow/react'
import { ChevronDown, ChevronUp, Ban, Clock, Hash, Image as ImageIcon } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeDefinition } from '@/data/node-registry'
import { getNodeColor } from '@/lib/node-colors'
import { getIcon } from '@/lib/icon-registry'
import { NODE_STATUS_META } from '@/lib/node-status'
import { PortHandle } from './PortHandle'
import { PropertyControl } from './PropertyControl'
import type { WorkflowNodeData } from '@/types/workflow'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

function DataNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as WorkflowNodeData
  const setNodePropertyValue = useWorkflowStore((s) => s.setNodePropertyValue)
  const toggleNodeCollapsed = useWorkflowStore((s) => s.toggleNodeCollapsed)

  const def = getNodeDefinition(d.definitionId)
  if (!def) {
    return (
      <div className="rounded-md border border-destructive bg-destructive/10 px-3 py-2 text-xs text-destructive">
        Unknown node: {d.definitionId}
      </div>
    )
  }

  const color = getNodeColor(d.color ?? def.color)
  const Icon = getIcon(d.icon ?? def.icon)
  const statusMeta = NODE_STATUS_META[d.status] ?? NODE_STATUS_META.ready
  const StatusIcon = statusMeta.icon
  const collapsed = Boolean(d.collapsed)
  const disabled = Boolean(d.disabled)
  const name = d.name ?? def.name

  return (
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
  )
}

export const DataNode = memo(DataNodeComponent)
