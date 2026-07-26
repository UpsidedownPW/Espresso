import { memo } from 'react'
import { NodeResizer, type NodeProps } from '@xyflow/react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeColor } from '@/lib/node-colors'
import type { StickyNoteNodeData } from '@/types/workflow'

function StickyNoteNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as StickyNoteNodeData
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const color = getNodeColor(d.color)

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={140}
        minHeight={120}
        lineClassName="!border-primary"
        handleClassName="!size-2 !border-primary !bg-background"
      />
      <div
        className="h-full w-full rounded-md p-2.5 shadow-md"
        style={{
          background: `color-mix(in oklab, ${color} 55%, var(--card))`,
          transform: 'rotate(-0.5deg)',
        }}
      >
        <textarea
          className="nodrag nowheel h-full w-full resize-none bg-transparent text-xs leading-snug text-black/80 outline-none placeholder:text-black/40 dark:text-black/90"
          value={d.text}
          placeholder="Sticky note..."
          onChange={(e) => updateNodeData(id, { text: e.target.value })}
        />
      </div>
    </>
  )
}

export const StickyNoteNode = memo(StickyNoteNodeComponent)
