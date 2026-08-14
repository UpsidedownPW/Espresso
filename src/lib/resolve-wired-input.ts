import type { FlowNode, FlowEdge } from '@/types/flow'
import { isDataNode } from '@/types/flow'
import { getNodeDefinition } from '@/data/node-registry'
import type { WorkflowNodeData } from '@/types/workflow'

export interface ResolvedImage {
  name: string
  dataUrl: string
}

/**
 * Inbound edges for `portName` on `nodeId`. Prefers an exact targetHandle
 * match, but falls back to any null-handle edge into the node — xyflow
 * sometimes drops the handle id to null for a connection dropped near (not
 * exactly on) a handle, even when the DOM handle has an explicit id. When a
 * node has multiple input ports, several sloppy connections can all show up
 * as null-handle edges, so callers must still validate the source's shape
 * before trusting a null-handle candidate.
 */
function candidateEdges(
  nodeId: string,
  portName: string,
  edges: FlowEdge[],
): FlowEdge[] {
  const exact = edges.filter(
    (e) => e.target === nodeId && e.targetHandle === portName,
  )
  if (exact.length > 0) return exact
  return edges.filter((e) => e.target === nodeId && e.targetHandle == null)
}

/**
 * Walks one hop upstream from `portName` on `nodeId` and pulls real image
 * bytes out of whatever's wired in. Three kinds of source carry real data
 * today: a 'file' property value (see PropertyControl's file case), a Veras
 * node's last received render (see VerasNode's message handler), and a real
 * generated image from GeminiRunner, stored as `llmResponseImage` — anything
 * else in the graph is still mock/display-only, so this intentionally
 * returns null rather than fabricating image data.
 */
export function resolveWiredImage(
  nodeId: string,
  portName: string,
  nodes: FlowNode[],
  edges: FlowEdge[],
): ResolvedImage | null {
  for (const edge of candidateEdges(nodeId, portName, edges)) {
    const source = nodes.find((n) => n.id === edge.source)
    if (!source) continue

    if (source.type === 'veras') {
      const render = (source.data as WorkflowNodeData).verasLastRender
      if (typeof render === 'string') {
        return { name: 'Veras render', dataUrl: render }
      }
      continue
    }

    if (source.type === 'imageMarkup') {
      const markup = (source.data as WorkflowNodeData).markupAnnotatedImage
      if (typeof markup === 'string' && markup) {
        return { name: 'Markup image', dataUrl: markup }
      }
      continue
    }

    if (!isDataNode(source)) continue

    const data = source.data as WorkflowNodeData

    if (typeof data.llmResponseImage === 'string' && data.llmResponseImage) {
      return { name: 'Gemini image', dataUrl: data.llmResponseImage }
    }

    const def = getNodeDefinition(data.definitionId)
    const fileProp = def?.properties.find((p) => p.type === 'file')
    if (!fileProp) continue

    const value = data.values?.[fileProp.key] as
      | { name: string; dataUrl: string }
      | string
      | undefined
    if (value && typeof value === 'object' && value.dataUrl) {
      return { name: value.name, dataUrl: value.dataUrl }
    }
  }
  return null
}

/**
 * Same idea as resolveWiredImage, but for plain text. Two kinds of source
 * carry real text: a genuine leaf input's own text/textarea property (e.g.
 * "Input Prompt" — nodes like the mock Claude/GPT have text properties too,
 * but those hold *their own* input fields, not a computed response) and a
 * real generated response from GeminiRunner, stored as `llmResponseText`
 * regardless of the node's input count.
 */
export function resolveWiredText(
  nodeId: string,
  portName: string,
  nodes: FlowNode[],
  edges: FlowEdge[],
): string | null {
  for (const edge of candidateEdges(nodeId, portName, edges)) {
    const source = nodes.find((n) => n.id === edge.source)
    if (!source) continue

    if (source.type === 'imageMarkup') {
      const notes = (source.data as WorkflowNodeData).markupNotes
      if (typeof notes === 'string' && notes.trim()) return notes
      continue
    }

    if (!isDataNode(source)) continue

    const data = source.data as WorkflowNodeData

    if (typeof data.llmResponseText === 'string' && data.llmResponseText.trim()) {
      return data.llmResponseText
    }

    const def = getNodeDefinition(data.definitionId)
    if (!def || def.inputs.length > 0) continue

    const textProp = def.properties.find(
      (p) => p.type === 'text' || p.type === 'textarea',
    )
    if (!textProp) continue

    const value = data.values?.[textProp.key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return null
}
