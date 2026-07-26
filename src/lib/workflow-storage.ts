import type { FlowNode, FlowEdge } from '@/types/flow'
import type { Viewport } from '@xyflow/react'

export interface SerializedWorkflow {
  nodes: FlowNode[]
  edges: FlowEdge[]
  viewport: Viewport
  savedAt: string
}

const WORKFLOWS_KEY = 'espresso.workflows'
const AUTOSAVE_KEY = 'espresso.autosave'

type WorkflowMap = Record<string, SerializedWorkflow>

function readWorkflowMap(): WorkflowMap {
  try {
    const raw = localStorage.getItem(WORKFLOWS_KEY)
    return raw ? (JSON.parse(raw) as WorkflowMap) : {}
  } catch {
    return {}
  }
}

export function listSavedWorkflows(): { name: string; savedAt: string }[] {
  const map = readWorkflowMap()
  return Object.entries(map)
    .map(([name, w]) => ({ name, savedAt: w.savedAt }))
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

export function saveWorkflowToStorage(
  name: string,
  nodes: FlowNode[],
  edges: FlowEdge[],
  viewport: Viewport,
): void {
  const map = readWorkflowMap()
  map[name] = { nodes, edges, viewport, savedAt: new Date().toISOString() }
  localStorage.setItem(WORKFLOWS_KEY, JSON.stringify(map))
}

export function loadWorkflowFromStorage(
  name: string,
): SerializedWorkflow | undefined {
  return readWorkflowMap()[name]
}

export function deleteWorkflowFromStorage(name: string): void {
  const map = readWorkflowMap()
  delete map[name]
  localStorage.setItem(WORKFLOWS_KEY, JSON.stringify(map))
}

export function writeAutosave(
  nodes: FlowNode[],
  edges: FlowEdge[],
  viewport: Viewport,
  workflowName: string,
): void {
  try {
    localStorage.setItem(
      AUTOSAVE_KEY,
      JSON.stringify({ nodes, edges, viewport, workflowName }),
    )
  } catch {
    // storage full or unavailable — ignore, autosave is best-effort
  }
}

export function readAutosave(): {
  nodes: FlowNode[]
  edges: FlowEdge[]
  viewport: Viewport
  workflowName: string
} | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
