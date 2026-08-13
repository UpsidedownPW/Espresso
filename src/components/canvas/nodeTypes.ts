import type { NodeTypes } from '@xyflow/react'
import { DataNode } from './DataNode'
import { CommentNode } from './CommentNode'
import { StickyNoteNode } from './StickyNoteNode'
import { GroupNode } from './GroupNode'
import { VerasNode } from './VerasNode'

export const nodeTypes: NodeTypes = {
  dataNode: DataNode,
  comment: CommentNode,
  stickyNote: StickyNoteNode,
  group: GroupNode,
  veras: VerasNode,
}
