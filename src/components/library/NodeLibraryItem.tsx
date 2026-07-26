import type { NodeDefinition } from '@/types/node-definition'
import { getIcon } from '@/lib/icon-registry'
import { getNodeColor } from '@/lib/node-colors'
import { getPortTypeMeta } from '@/lib/port-types'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { Badge } from '@/components/ui/badge'

interface NodeLibraryItemProps {
  def: NodeDefinition
}

export function NodeLibraryItem({ def }: NodeLibraryItemProps) {
  const addNodeFromDefinition = useWorkflowStore(
    (s) => s.addNodeFromDefinition,
  )
  const Icon = getIcon(def.icon)
  const color = getNodeColor(def.color)

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/espresso-node-def', def.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      onDoubleClick={() =>
        addNodeFromDefinition(def, {
          x: 260 + Math.random() * 160,
          y: 160 + Math.random() * 160,
        })
      }
      title="Drag onto canvas or double-click to add"
      className="group cursor-grab space-y-1.5 rounded-md border border-transparent p-2 transition-colors hover:border-border hover:bg-accent/60 active:cursor-grabbing"
    >
      <div className="flex items-start gap-2">
        <div
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md"
          style={{ background: `color-mix(in oklab, ${color} 22%, transparent)` }}
        >
          <Icon className="size-3.5" style={{ color }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-medium">{def.name}</div>
          <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {def.description}
          </p>
        </div>
      </div>

      {(def.inputs.length > 0 || def.outputs.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-8 text-[10px] text-muted-foreground">
          {def.inputs.map((p) => (
            <span key={`in-${p.name}`} className="flex items-center gap-1">
              <span
                className="size-1.5 rounded-full"
                style={{ background: getPortTypeMeta(p.type).color }}
              />
              {p.name}
            </span>
          ))}
          {def.inputs.length > 0 && def.outputs.length > 0 && (
            <span className="text-border">→</span>
          )}
          {def.outputs.map((p) => (
            <span key={`out-${p.name}`} className="flex items-center gap-1">
              <span
                className="size-1.5 rounded-full"
                style={{ background: getPortTypeMeta(p.type).color }}
              />
              {p.name}
            </span>
          ))}
        </div>
      )}

      {def.tags && def.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pl-8">
          {def.tags.slice(0, 4).map((tag) => (
            <Badge
              key={tag}
              variant="secondary"
              className="h-4 rounded-sm px-1 text-[9px] font-normal"
            >
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}
