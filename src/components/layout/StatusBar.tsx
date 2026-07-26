import { Boxes, Spline, MousePointer2, ZoomIn, Grid3x3, Map } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/lib/utils'

export function StatusBar() {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const viewport = useWorkflowStore((s) => s.viewport)
  const simulationActive = useWorkflowStore((s) => s.simulationActive)

  const showGrid = useUIStore((s) => s.showGrid)
  const setShowGrid = useUIStore((s) => s.setShowGrid)
  const showMinimap = useUIStore((s) => s.showMinimap)
  const setShowMinimap = useUIStore((s) => s.setShowMinimap)
  const snapToGrid = useUIStore((s) => s.snapToGrid)
  const setSnapToGrid = useUIStore((s) => s.setSnapToGrid)

  const selectedCount = nodes.filter((n) => n.selected).length

  return (
    <div className="flex h-7 shrink-0 items-center gap-4 border-t border-border bg-card px-3 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1">
        <Boxes className="size-3" /> {nodes.length} nodes
      </span>
      <span className="flex items-center gap-1">
        <Spline className="size-3" /> {edges.length} edges
      </span>
      {selectedCount > 0 && (
        <span className="flex items-center gap-1">
          <MousePointer2 className="size-3" /> {selectedCount} selected
        </span>
      )}
      <span className="flex items-center gap-1">
        <ZoomIn className="size-3" /> {Math.round(viewport.zoom * 100)}%
      </span>

      <div className="flex-1" />

      {simulationActive && (
        <span className="flex items-center gap-1.5 text-sky-500">
          <span className="size-1.5 animate-pulse rounded-full bg-sky-500" />
          Simulating run…
        </span>
      )}

      <button
        type="button"
        onClick={() => setSnapToGrid(!snapToGrid)}
        className={cn('hover:text-foreground', snapToGrid && 'text-foreground')}
      >
        Snap
      </button>
      <button
        type="button"
        onClick={() => setShowGrid(!showGrid)}
        className={cn(
          'flex items-center gap-1 hover:text-foreground',
          showGrid && 'text-foreground',
        )}
      >
        <Grid3x3 className="size-3" /> Grid
      </button>
      <button
        type="button"
        onClick={() => setShowMinimap(!showMinimap)}
        className={cn(
          'flex items-center gap-1 hover:text-foreground',
          showMinimap && 'text-foreground',
        )}
      >
        <Map className="size-3" /> Minimap
      </button>
    </div>
  )
}
