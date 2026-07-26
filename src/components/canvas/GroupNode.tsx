import { memo } from 'react'
import { NodeResizer, type NodeProps } from '@xyflow/react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeColor } from '@/lib/node-colors'
import type { GroupNodeData } from '@/types/workflow'

function GroupNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as GroupNodeData
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const color = getNodeColor(d.color)

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={240}
        minHeight={180}
        lineClassName="!border-primary"
        handleClassName="!size-2 !border-primary !bg-background"
      />
      <div
        className="h-full w-full rounded-lg border-2 border-dashed"
        style={{
          background: `color-mix(in oklab, ${color} 6%, transparent)`,
          borderColor: `color-mix(in oklab, ${color} 45%, var(--border))`,
        }}
      >
        <input
          className="nodrag w-full truncate rounded-t-md bg-transparent px-2 py-1 text-xs font-semibold outline-none"
          style={{ color }}
          value={d.title}
          onChange={(e) => updateNodeData(id, { title: e.target.value })}
        />
      </div>
    </>
  )
}

export const GroupNode = memo(GroupNodeComponent)
