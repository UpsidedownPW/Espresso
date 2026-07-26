import type { NodeDefinition } from '@/types/node-definition'

// Every node definition lives in its own JSON file under ./nodes and is loaded
// dynamically at build time. Adding a new node type requires only dropping a
// new JSON file here — no application code changes.
const modules = import.meta.glob('./nodes/*.json', { eager: true })

export const NODE_DEFINITIONS: NodeDefinition[] = Object.values(modules).map(
  (mod) => (mod as { default: NodeDefinition }).default,
)

export const NODE_DEFINITIONS_BY_ID: Record<string, NodeDefinition> =
  Object.fromEntries(NODE_DEFINITIONS.map((def) => [def.id, def]))

export function getNodeDefinition(id: string): NodeDefinition | undefined {
  return NODE_DEFINITIONS_BY_ID[id]
}

export const NODE_CATEGORIES: string[] = [
  'Prompt',
  'Language Models',
  'HUB',
  'Image',
  'Video',
  'Audio',
  'Vision',
  'Utilities',
  'Logic',
  'Data',
  'Files',
  'Memory',
  'Input',
  'Output',
  'Custom',
]
