import type { FlowNode } from '@/types/flow'
import type {
  CommentNodeData,
  StickyNoteNodeData,
  GroupNodeData,
} from '@/types/workflow'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { NODE_COLOR_NAMES, getNodeColor } from '@/lib/node-colors'
import { cn } from '@/lib/utils'

export function AnnotationInspector({ node }: { node: FlowNode }) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const data = node.data as CommentNodeData | StickyNoteNodeData | GroupNodeData

  const kindLabel =
    node.type === 'group'
      ? 'Group'
      : node.type === 'comment'
        ? 'Comment'
        : 'Sticky Note'

  return (
    <div className="space-y-4 overflow-y-auto px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {kindLabel}
      </p>

      {node.type === 'group' ? (
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">Title</Label>
          <Input
            className="h-8 text-sm"
            value={(data as GroupNodeData).title}
            onChange={(e) => updateNodeData(node.id, { title: e.target.value })}
          />
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">Text</Label>
          <Textarea
            className="min-h-24 text-xs"
            value={(data as CommentNodeData | StickyNoteNodeData).text}
            onChange={(e) => updateNodeData(node.id, { text: e.target.value })}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-[11px] text-muted-foreground">Color</Label>
        <div className="flex flex-wrap gap-1.5">
          {NODE_COLOR_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              title={name}
              onClick={() => updateNodeData(node.id, { color: name })}
              className={cn(
                'size-5 rounded-full ring-offset-2 ring-offset-background transition-all hover:scale-110',
                data.color === name && 'ring-2 ring-ring',
              )}
              style={{ background: getNodeColor(name) }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
