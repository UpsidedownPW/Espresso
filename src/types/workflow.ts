export type NodeStatus =
  | 'ready'
  | 'warning'
  | 'error'
  | 'disabled'
  | 'queued'
  | 'running'
  | 'success'
  | 'failed'

export interface WorkflowNodeData {
  /** id of the NodeDefinition this instance was created from */
  definitionId: string
  /** overrides definition name if renamed */
  name?: string
  notes?: string
  color?: string
  icon?: string
  collapsed?: boolean
  disabled?: boolean
  status: NodeStatus
  /** current values keyed by PropertyDefinition.key */
  values: Record<string, unknown>
  /** fake runtime stats shown during/after mock simulation */
  runtime?: {
    elapsedMs?: number
    tokens?: number
    images?: number
  }
  [key: string]: unknown
}

export interface CommentNodeData {
  kind: 'comment'
  text: string
  color: string
  [key: string]: unknown
}

export interface StickyNoteNodeData {
  kind: 'sticky-note'
  text: string
  color: string
  [key: string]: unknown
}

export interface GroupNodeData {
  kind: 'group'
  title: string
  color: string
  [key: string]: unknown
}

export type EdgeType = 'bezier' | 'straight' | 'step'

export interface WorkflowEdgeData {
  label?: string
  color?: string
  edgeType?: EdgeType
  animated?: boolean
  portType?: string
  [key: string]: unknown
}
