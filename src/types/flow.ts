import type { Node, Edge } from '@xyflow/react'
import type {
  WorkflowNodeData,
  CommentNodeData,
  StickyNoteNodeData,
  GroupNodeData,
  WorkflowEdgeData,
} from '@/types/workflow'

export type FlowNodeData =
  | WorkflowNodeData
  | CommentNodeData
  | StickyNoteNodeData
  | GroupNodeData

export type FlowNode = Node<FlowNodeData>
export type FlowEdge = Edge<WorkflowEdgeData>

export function isDataNode(
  node: FlowNode,
): node is Node<WorkflowNodeData> {
  return node.type === 'dataNode'
}

export function isCommentNode(node: FlowNode): node is Node<CommentNodeData> {
  return node.type === 'comment'
}

export function isStickyNoteNode(
  node: FlowNode,
): node is Node<StickyNoteNodeData> {
  return node.type === 'stickyNote'
}

export function isGroupNode(node: FlowNode): node is Node<GroupNodeData> {
  return node.type === 'group'
}
