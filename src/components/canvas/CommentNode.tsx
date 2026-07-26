import { memo } from 'react'
import { NodeResizer, type NodeProps } from '@xyflow/react'
import { MessageCircle } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeColor } from '@/lib/node-colors'
import type { CommentNodeData } from '@/types/workflow'

function CommentNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as CommentNodeData
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const color = getNodeColor(d.color)

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={160}
        minHeight={80}
        lineClassName="!border-primary"
        handleClassName="!size-2 !border-primary !bg-background"
      />
      <div
        className="flex h-full w-full flex-col rounded-lg border p-2 shadow-sm"
        style={{
          background: `color-mix(in oklab, ${color} 12%, var(--card))`,
          borderColor: `color-mix(in oklab, ${color} 40%, var(--border))`,
        }}
      >
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground">
          <MessageCircle className="size-3" style={{ color }} />
          Comment
        </div>
        <textarea
          className="nodrag nowheel flex-1 resize-none bg-transparent text-xs leading-snug outline-none placeholder:text-muted-foreground"
          value={d.text}
          placeholder="Write a comment... (markdown supported)"
          onChange={(e) => updateNodeData(id, { text: e.target.value })}
        />
      </div>
    </>
  )
}

export const CommentNode = memo(CommentNodeComponent)
