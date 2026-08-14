import { useWorkflowStore } from '@/store/useWorkflowStore'
import { NodeInspector } from '@/components/inspector/NodeInspector'
import { EdgeInspector } from '@/components/inspector/EdgeInspector'
import { AnnotationInspector } from '@/components/inspector/AnnotationInspector'
import { SlidersHorizontal } from 'lucide-react'

export function InspectorPanel() {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)

  const selectedNodes = nodes.filter((n) => n.selected)
  const selectedEdges = edges.filter((e) => e.selected)

  let content: React.ReactNode
  let title = 'Inspector'

  if (selectedNodes.length === 1 && selectedEdges.length === 0) {
    const node = selectedNodes[0]
    const isDataDriven =
      node.type === 'dataNode' || node.type === 'veras' || node.type === 'imageMarkup'
    title = isDataDriven ? 'Node' : 'Annotation'
    content = isDataDriven ? (
      <NodeInspector node={node} />
    ) : (
      <AnnotationInspector node={node} />
    )
  } else if (selectedNodes.length > 1) {
    title = 'Multiple Nodes'
    content = (
      <p className="p-3 text-xs text-muted-foreground">
        {selectedNodes.length} nodes selected. Select a single node to edit
        its properties.
      </p>
    )
  } else if (selectedEdges.length === 1) {
    title = 'Edge'
    content = <EdgeInspector edge={selectedEdges[0]} />
  } else if (selectedEdges.length > 1) {
    title = 'Multiple Edges'
    content = (
      <p className="p-3 text-xs text-muted-foreground">
        {selectedEdges.length} edges selected. Select a single edge to edit
        its properties.
      </p>
    )
  } else {
    content = (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <SlidersHorizontal className="size-6 text-muted-foreground/50" />
        <p className="text-xs text-muted-foreground">
          Select a node or edge on the canvas to inspect and edit it here.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col border-l border-border bg-card/40">
      <div className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </div>
      <div className="flex-1 overflow-hidden">{content}</div>
    </div>
  )
}
