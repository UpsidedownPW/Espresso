import { create } from 'zustand'
import {
  applyNodeChanges,
  applyEdgeChanges,
  type NodeChange,
  type EdgeChange,
  type Connection,
  type Viewport,
} from '@xyflow/react'
import type { FlowNode, FlowEdge } from '@/types/flow'
import type { NodeDefinition } from '@/types/node-definition'
import type {
  NodeStatus,
  WorkflowNodeData,
  CommentNodeData,
  StickyNoteNodeData,
  GroupNodeData,
} from '@/types/workflow'
import { getNodeDefinition } from '@/data/node-registry'
import { buildDefaultValues } from '@/lib/property-defaults'
import { applyEdgeVisuals } from '@/lib/edge-visuals'
import { readAutosave } from '@/lib/workflow-storage'

interface HistorySnapshot {
  nodes: FlowNode[]
  edges: FlowEdge[]
}

interface ClipboardData {
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export type AnnotationKind = 'comment' | 'stickyNote' | 'group'

const HISTORY_LIMIT = 60

function cloneSnapshot(nodes: FlowNode[], edges: FlowEdge[]): HistorySnapshot {
  return {
    nodes: nodes.map((n) => ({ ...n, data: { ...n.data } })),
    edges: edges.map((e) => ({ ...e, data: { ...e.data } })),
  }
}

// When a group node is deleted, its children would otherwise keep a
// parentId pointing at nothing and a position that's meaningless without
// the parent's frame of reference — convert them back to absolute
// positions and detach them instead.
function detachOrphans(nodes: FlowNode[], removedIds: Set<string>): FlowNode[] {
  const removedById = new Map(nodes.filter((n) => removedIds.has(n.id)).map((n) => [n.id, n]))
  return nodes.map((n) => {
    if (!n.parentId || !removedIds.has(n.parentId)) return n
    const parentPos = removedById.get(n.parentId)?.position ?? { x: 0, y: 0 }
    const { parentId: _parentId, ...rest } = n
    return {
      ...rest,
      position: { x: n.position.x + parentPos.x, y: n.position.y + parentPos.y },
    }
  })
}

interface WorkflowState {
  workflowName: string
  nodes: FlowNode[]
  edges: FlowEdge[]
  viewport: Viewport
  past: HistorySnapshot[]
  future: HistorySnapshot[]
  clipboard: ClipboardData | null
  simulationActive: boolean

  onNodesChange: (changes: NodeChange<FlowNode>[]) => void
  onEdgesChange: (changes: EdgeChange<FlowEdge>[]) => void
  onConnect: (connection: Connection) => void
  setViewport: (viewport: Viewport) => void
  setNodes: (nodes: FlowNode[]) => void
  setEdges: (edges: FlowEdge[]) => void

  addNodeFromDefinition: (
    def: NodeDefinition,
    position: { x: number; y: number },
  ) => string
  addAnnotationNode: (
    kind: AnnotationKind,
    position: { x: number; y: number },
  ) => string
  ungroupNode: (id: string) => void

  updateNodeData: (id: string, partial: Record<string, unknown>) => void
  setNodePropertyValue: (id: string, key: string, value: unknown) => void
  setNodeStatus: (id: string, status: NodeStatus) => void
  renameNode: (id: string, name: string) => void
  setNodeNotes: (id: string, notes: string) => void
  setNodeColor: (id: string, color: string) => void
  setNodeIcon: (id: string, icon: string) => void
  toggleNodeDisabled: (id: string) => void
  toggleNodeCollapsed: (id: string) => void

  updateEdgeData: (id: string, partial: Record<string, unknown>) => void

  deleteSelection: () => void
  deleteNodesByIds: (ids: string[]) => void
  selectOnly: (ids: string[]) => void
  duplicateNodes: (ids: string[]) => void
  copySelection: () => void
  pasteClipboard: (position?: { x: number; y: number }) => void

  commit: () => void
  undo: () => void
  redo: () => void

  newWorkflow: () => void
  exportWorkflow: () => { nodes: FlowNode[]; edges: FlowEdge[]; viewport: Viewport }
  importWorkflow: (data: {
    nodes: FlowNode[]
    edges: FlowEdge[]
    viewport?: Viewport
  }) => void
  setWorkflowName: (name: string) => void
  setSimulationActive: (active: boolean) => void
}

const initialViewport: Viewport = { x: 0, y: 0, zoom: 1 }

// Hydrate synchronously from localStorage at store-creation time (not in a
// post-mount effect) so React Flow's `defaultViewport` — only read once on
// mount — picks up the restored pan/zoom on the very first render.
const autosave = readAutosave()

export const useWorkflowStore = create<WorkflowState>()((set, get) => ({
  workflowName: autosave?.workflowName ?? 'Untitled Workflow',
  nodes: autosave?.nodes ?? [],
  edges: autosave?.edges ?? [],
  viewport: autosave?.viewport ?? initialViewport,
  past: [],
  future: [],
  clipboard: null,
  simulationActive: false,

  onNodesChange: (changes) => {
    const meaningful = changes.some(
      (c) =>
        c.type === 'remove' ||
        (c.type === 'position' && c.dragging === false) ||
        (c.type === 'dimensions' && c.resizing === false),
    )
    if (meaningful) get().commit()
    set((s) => ({ nodes: applyNodeChanges(changes, s.nodes) }))
  },

  onEdgesChange: (changes) => {
    const meaningful = changes.some((c) => c.type === 'remove')
    if (meaningful) get().commit()
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges) }))
  },

  onConnect: (connection) => {
    if (!connection.source || !connection.target) return
    get().commit()
    const sourceNode = get().nodes.find((n) => n.id === connection.source)
    let portType: string | undefined
    if (
      sourceNode &&
      (sourceNode.type === 'dataNode' ||
        sourceNode.type === 'veras' ||
        sourceNode.type === 'imageMarkup')
    ) {
      const def = getNodeDefinition(
        (sourceNode.data as WorkflowNodeData).definitionId,
      )
      portType = def?.outputs.find((o) => o.name === connection.sourceHandle)
        ?.type
    }
    const edge: FlowEdge = applyEdgeVisuals({
      id: `edge-${crypto.randomUUID()}`,
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
      data: { edgeType: 'bezier', animated: false, portType },
    })
    set((s) => ({ edges: [...s.edges, edge] }))
  },

  setViewport: (viewport) => set({ viewport }),
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  addNodeFromDefinition: (def, position) => {
    get().commit()
    const id = `node-${crypto.randomUUID()}`
    // Veras needs a real browser-integration renderer (embedded iframe +
    // postMessage), not the generic property-driven DataNode — same reason
    // comment/stickyNote/group get their own node types. Image Markup needs
    // its own type for the same reason: a large custom drawing surface, not
    // a form of PropertyControls.
    const type =
      def.id === 'veras'
        ? 'veras'
        : def.id === 'image-markup'
          ? 'imageMarkup'
          : 'dataNode'
    const node: FlowNode = {
      id,
      type,
      position,
      data: {
        definitionId: def.id,
        status: 'ready',
        values: buildDefaultValues(def.properties),
        color: def.color,
        icon: def.icon,
      } satisfies WorkflowNodeData,
    }
    set((s) => ({ nodes: [...s.nodes, node] }))
    return id
  },

  addAnnotationNode: (kind, position) => {
    get().commit()
    const id = `node-${crypto.randomUUID()}`

    // Grouping a selection wraps it in a group node sized to fit, and
    // parents the selected nodes to it (xyflow's parentId) so dragging the
    // group moves them together — an empty group box otherwise, same as
    // comment/sticky note.
    if (kind === 'group') {
      const selected = get().nodes.filter((n) => n.selected && !n.parentId)
      if (selected.length > 0) {
        const PADDING = 48
        const TITLE_HEIGHT = 32
        const DEFAULT_W = 260
        const DEFAULT_H = 140
        const bounds = selected.reduce(
          (acc, n) => {
            const w = n.measured?.width ?? n.width ?? DEFAULT_W
            const h = n.measured?.height ?? n.height ?? DEFAULT_H
            return {
              minX: Math.min(acc.minX, n.position.x),
              minY: Math.min(acc.minY, n.position.y),
              maxX: Math.max(acc.maxX, n.position.x + w),
              maxY: Math.max(acc.maxY, n.position.y + h),
            }
          },
          { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
        )
        const groupPos = { x: bounds.minX - PADDING, y: bounds.minY - PADDING - TITLE_HEIGHT }
        const groupNode: FlowNode = {
          id,
          type: 'group',
          position: groupPos,
          data: { kind: 'group', title: 'Group', color: 'blue' } satisfies GroupNodeData,
          width: bounds.maxX - bounds.minX + PADDING * 2,
          height: bounds.maxY - bounds.minY + PADDING * 2 + TITLE_HEIGHT,
          zIndex: -1,
        }
        const selectedIds = new Set(selected.map((n) => n.id))
        set((s) => ({
          nodes: [
            groupNode,
            ...s.nodes.map((n) =>
              selectedIds.has(n.id)
                ? {
                    ...n,
                    parentId: id,
                    position: { x: n.position.x - groupPos.x, y: n.position.y - groupPos.y },
                  }
                : n,
            ),
          ],
        }))
        return id
      }
    }

    let data: CommentNodeData | StickyNoteNodeData | GroupNodeData
    let type: string
    let size: { width: number; height: number }
    if (kind === 'comment') {
      data = { kind: 'comment', text: 'Comment', color: 'gray' }
      type = 'comment'
      size = { width: 220, height: 100 }
    } else if (kind === 'stickyNote') {
      data = { kind: 'sticky-note', text: 'Sticky note', color: 'yellow' }
      type = 'stickyNote'
      size = { width: 200, height: 160 }
    } else {
      data = { kind: 'group', title: 'Group', color: 'blue' }
      type = 'group'
      size = { width: 400, height: 300 }
    }
    const node: FlowNode = {
      id,
      type,
      position,
      data,
      width: size.width,
      height: size.height,
      zIndex: kind === 'group' ? -1 : undefined,
    }
    set((s) => ({ nodes: [...s.nodes, node] }))
    return id
  },

  ungroupNode: (id) => {
    get().commit()
    set((s) => ({
      nodes: detachOrphans(s.nodes, new Set([id])).filter((n) => n.id !== id),
    }))
  },

  updateNodeData: (id, partial) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...partial } } : n,
      ),
    }))
  },

  setNodePropertyValue: (id, key, value) => {
    set((s) => ({
      nodes: s.nodes.map((n) => {
        if (n.id !== id || n.type !== 'dataNode') return n
        const data = n.data as WorkflowNodeData
        return {
          ...n,
          data: { ...data, values: { ...data.values, [key]: value } },
        }
      }),
    }))
  },

  setNodeStatus: (id, status) => get().updateNodeData(id, { status }),
  renameNode: (id, name) => get().updateNodeData(id, { name }),
  setNodeNotes: (id, notes) => get().updateNodeData(id, { notes }),
  setNodeColor: (id, color) => get().updateNodeData(id, { color }),
  setNodeIcon: (id, icon) => get().updateNodeData(id, { icon }),
  toggleNodeDisabled: (id) => {
    const node = get().nodes.find((n) => n.id === id)
    if (!node) return
    get().updateNodeData(id, { disabled: !(node.data as WorkflowNodeData).disabled })
  },
  toggleNodeCollapsed: (id) => {
    const node = get().nodes.find((n) => n.id === id)
    if (!node) return
    get().updateNodeData(id, {
      collapsed: !(node.data as WorkflowNodeData).collapsed,
    })
  },

  updateEdgeData: (id, partial) => {
    get().commit()
    set((s) => ({
      edges: s.edges.map((e) =>
        e.id === id
          ? applyEdgeVisuals({ ...e, data: { ...e.data, ...partial } })
          : e,
      ),
    }))
  },

  deleteSelection: () => {
    const { nodes, edges } = get()
    const selectedNodeIds = new Set(
      nodes.filter((n) => n.selected).map((n) => n.id),
    )
    const selectedEdgeIds = new Set(
      edges.filter((e) => e.selected).map((e) => e.id),
    )
    if (selectedNodeIds.size === 0 && selectedEdgeIds.size === 0) return
    get().commit()
    set((s) => ({
      nodes: detachOrphans(s.nodes, selectedNodeIds).filter((n) => !selectedNodeIds.has(n.id)),
      edges: s.edges.filter(
        (e) =>
          !selectedEdgeIds.has(e.id) &&
          !selectedNodeIds.has(e.source) &&
          !selectedNodeIds.has(e.target),
      ),
    }))
  },

  deleteNodesByIds: (ids) => {
    if (ids.length === 0) return
    get().commit()
    const idSet = new Set(ids)
    set((s) => ({
      nodes: detachOrphans(s.nodes, idSet).filter((n) => !idSet.has(n.id)),
      edges: s.edges.filter(
        (e) => !idSet.has(e.source) && !idSet.has(e.target),
      ),
    }))
  },

  selectOnly: (ids) => {
    const idSet = new Set(ids)
    set((s) => ({
      nodes: s.nodes.map((n) => ({ ...n, selected: idSet.has(n.id) })),
      edges: s.edges.map((e) => ({ ...e, selected: false })),
    }))
  },

  duplicateNodes: (ids) => {
    if (ids.length === 0) return
    get().commit()
    const idMap = new Map<string, string>()
    const { nodes, edges } = get()
    const clones = nodes
      .filter((n) => ids.includes(n.id))
      .map((n) => {
        const newId = `node-${crypto.randomUUID()}`
        idMap.set(n.id, newId)
        return {
          ...n,
          id: newId,
          selected: true,
          position: { x: n.position.x + 32, y: n.position.y + 32 },
          data: { ...n.data },
        }
      })
    const clonedEdges = edges
      .filter((e) => idMap.has(e.source) && idMap.has(e.target))
      .map((e) =>
        applyEdgeVisuals({
          ...e,
          id: `edge-${crypto.randomUUID()}`,
          source: idMap.get(e.source)!,
          target: idMap.get(e.target)!,
          selected: false,
        }),
      )
    set((s) => ({
      nodes: [
        ...s.nodes.map((n) => ({ ...n, selected: false })),
        ...clones,
      ],
      edges: [...s.edges, ...clonedEdges],
    }))
  },

  copySelection: () => {
    const { nodes, edges } = get()
    const selected = nodes.filter((n) => n.selected)
    if (selected.length === 0) return
    const ids = new Set(selected.map((n) => n.id))
    const relevantEdges = edges.filter(
      (e) => ids.has(e.source) && ids.has(e.target),
    )
    set({ clipboard: cloneSnapshot(selected, relevantEdges) })
  },

  pasteClipboard: (position) => {
    const { clipboard } = get()
    if (!clipboard || clipboard.nodes.length === 0) return
    get().commit()
    const idMap = new Map<string, string>()
    const minX = Math.min(...clipboard.nodes.map((n) => n.position.x))
    const minY = Math.min(...clipboard.nodes.map((n) => n.position.y))
    const offsetX = position ? position.x - minX : 48
    const offsetY = position ? position.y - minY : 48
    const clones = clipboard.nodes.map((n) => {
      const newId = `node-${crypto.randomUUID()}`
      idMap.set(n.id, newId)
      return {
        ...n,
        id: newId,
        selected: true,
        position: {
          x: n.position.x + offsetX,
          y: n.position.y + offsetY,
        },
        data: { ...n.data },
      }
    })
    const clonedEdges = clipboard.edges.map((e) =>
      applyEdgeVisuals({
        ...e,
        id: `edge-${crypto.randomUUID()}`,
        source: idMap.get(e.source)!,
        target: idMap.get(e.target)!,
        selected: false,
      }),
    )
    set((s) => ({
      nodes: [...s.nodes.map((n) => ({ ...n, selected: false })), ...clones],
      edges: [...s.edges, ...clonedEdges],
    }))
  },

  commit: () => {
    const { nodes, edges, past } = get()
    const snapshot = cloneSnapshot(nodes, edges)
    set({ past: [...past, snapshot].slice(-HISTORY_LIMIT), future: [] })
  },

  undo: () => {
    const { past, nodes, edges, future } = get()
    if (past.length === 0) return
    const previous = past[past.length - 1]
    set({
      nodes: previous.nodes,
      edges: previous.edges,
      past: past.slice(0, -1),
      future: [cloneSnapshot(nodes, edges), ...future].slice(0, HISTORY_LIMIT),
    })
  },

  redo: () => {
    const { future, nodes, edges, past } = get()
    if (future.length === 0) return
    const next = future[0]
    set({
      nodes: next.nodes,
      edges: next.edges,
      future: future.slice(1),
      past: [...past, cloneSnapshot(nodes, edges)].slice(-HISTORY_LIMIT),
    })
  },

  newWorkflow: () => {
    get().commit()
    set({
      nodes: [],
      edges: [],
      viewport: initialViewport,
      workflowName: 'Untitled Workflow',
    })
  },

  exportWorkflow: () => {
    const { nodes, edges, viewport } = get()
    return { nodes, edges, viewport }
  },

  importWorkflow: (data) => {
    get().commit()
    set({
      nodes: data.nodes,
      edges: data.edges,
      viewport: data.viewport ?? initialViewport,
    })
  },

  setWorkflowName: (name) => set({ workflowName: name }),
  setSimulationActive: (active) => set({ simulationActive: active }),
}))
