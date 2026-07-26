import type { FlowEdge } from '@/types/flow'
import type { EdgeType } from '@/types/workflow'
import { getPortTypeMeta } from '@/lib/port-types'
import type { PortType } from '@/types/node-definition'

const EDGE_TYPE_TO_RF: Record<EdgeType, string> = {
  bezier: 'default',
  straight: 'straight',
  step: 'step',
}

/** Syncs an edge's React Flow-native fields (type/animated/style/label) from our `data`. */
export function applyEdgeVisuals(edge: FlowEdge): FlowEdge {
  const data = edge.data ?? {}
  const edgeType = data.edgeType ?? 'bezier'
  const color =
    data.color ??
    (data.portType ? getPortTypeMeta(data.portType as PortType).color : '#6b7280')
  return {
    ...edge,
    type: EDGE_TYPE_TO_RF[edgeType],
    animated: Boolean(data.animated),
    label: data.label,
    style: { ...edge.style, stroke: color, strokeWidth: 2 },
    data: { ...data, edgeType, color },
  }
}
