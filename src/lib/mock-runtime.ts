import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeDefinition } from '@/data/node-registry'
import type { WorkflowNodeData } from '@/types/workflow'

let timers: ReturnType<typeof setTimeout>[] = []

const STEP_DELAY = 650
const RUN_DURATION = 950

function restoreEdgeAnimation() {
  const store = useWorkflowStore.getState()
  store.setEdges(
    store.edges.map((e) => ({
      ...e,
      animated: Boolean(e.data?.animated),
    })),
  )
}

function pulseEdgesFrom(sourceIds: string[], pulse: boolean) {
  const store = useWorkflowStore.getState()
  const sourceSet = new Set(sourceIds)
  store.setEdges(
    store.edges.map((e) =>
      sourceSet.has(e.source)
        ? { ...e, animated: pulse ? true : Boolean(e.data?.animated) }
        : e,
    ),
  )
}

export function stopMockSimulation() {
  timers.forEach(clearTimeout)
  timers = []
  restoreEdgeAnimation()
  useWorkflowStore.getState().setSimulationActive(false)
}

/** Computes topological layers (BFS by in-degree) over the dataNode subgraph. */
function computeLayers(nodeIds: string[], edges: { source: string; target: string }[]) {
  const inDegree = new Map<string, number>()
  nodeIds.forEach((id) => inDegree.set(id, 0))
  const adjacency = new Map<string, string[]>()
  edges.forEach((e) => {
    if (!inDegree.has(e.target) || !inDegree.has(e.source)) return
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1)
    const list = adjacency.get(e.source) ?? []
    list.push(e.target)
    adjacency.set(e.source, list)
  })

  const layers: string[][] = []
  const remaining = new Set(nodeIds)
  const degree = new Map(inDegree)

  while (remaining.size > 0) {
    const layer = [...remaining].filter((id) => (degree.get(id) ?? 0) === 0)
    if (layer.length === 0) {
      layers.push([...remaining])
      break
    }
    layers.push(layer)
    layer.forEach((id) => {
      remaining.delete(id)
      ;(adjacency.get(id) ?? []).forEach((t) => {
        degree.set(t, (degree.get(t) ?? 0) - 1)
      })
    })
  }
  return layers
}

export function runMockSimulation() {
  stopMockSimulation()
  const store = useWorkflowStore.getState()
  const dataNodes = store.nodes.filter(
    (n) => n.type === 'dataNode' && !(n.data as WorkflowNodeData).disabled,
  )
  if (dataNodes.length === 0) return

  const nodeIds = dataNodes.map((n) => n.id)
  const idSet = new Set(nodeIds)
  const edges = store.edges.filter(
    (e) => idSet.has(e.source) && idSet.has(e.target),
  )
  const layers = computeLayers(nodeIds, edges)

  store.setSimulationActive(true)
  dataNodes.forEach((n) => {
    store.updateNodeData(n.id, { status: 'queued', runtime: {} })
  })

  layers.forEach((layer, layerIndex) => {
    const startAt = layerIndex * (STEP_DELAY + RUN_DURATION)

    timers.push(
      setTimeout(() => {
        layer.forEach((id) => {
          useWorkflowStore.getState().updateNodeData(id, { status: 'running' })
        })
        pulseEdgesFrom(layer, true)
      }, startAt),
    )

    timers.push(
      setTimeout(() => {
        layer.forEach((id) => {
          const node = useWorkflowStore
            .getState()
            .nodes.find((n) => n.id === id)
          const def = node
            ? getNodeDefinition((node.data as WorkflowNodeData).definitionId)
            : undefined
          const runtime: NonNullable<WorkflowNodeData['runtime']> = {
            elapsedMs: Math.round(400 + Math.random() * 2200),
          }
          if (def?.outputs.some((o) => o.type === 'text' || o.type === 'prompt')) {
            runtime.tokens = Math.round(50 + Math.random() * 900)
          }
          if (def?.outputs.some((o) => o.type === 'image')) {
            runtime.images = 1
          }
          const failed = Math.random() < 0.06
          useWorkflowStore.getState().updateNodeData(id, {
            status: failed ? 'failed' : 'success',
            runtime,
          })
        })
        pulseEdgesFrom(layer, false)
        if (layerIndex === layers.length - 1) {
          useWorkflowStore.getState().setSimulationActive(false)
        }
      }, startAt + RUN_DURATION),
    )
  })
}
