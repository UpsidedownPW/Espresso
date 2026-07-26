export type PortType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'json'
  | 'number'
  | 'boolean'
  | 'mask'
  | 'model'
  | 'prompt'
  | 'embedding'
  | 'directory'
  | 'file'
  | 'unknown'

export interface PortDefinition {
  name: string
  type: PortType
  description?: string
}

export type PropertyControlType =
  | 'text'
  | 'textarea'
  | 'slider'
  | 'number'
  | 'toggle'
  | 'dropdown'
  | 'color'
  | 'file'
  | 'json'

export interface PropertyDefinition {
  key: string
  type: PropertyControlType
  label: string
  placeholder?: string
  defaultValue?: unknown
  min?: number
  max?: number
  step?: number
  options?: { label: string; value: string }[]
}

export type NodeCategory =
  | 'Prompt'
  | 'Language Models'
  | 'HUB'
  | 'Image'
  | 'Video'
  | 'Audio'
  | 'Vision'
  | 'Utilities'
  | 'Logic'
  | 'Data'
  | 'Files'
  | 'Memory'
  | 'Input'
  | 'Output'
  | 'Custom'

export interface NodeDefinition {
  id: string
  category: NodeCategory
  name: string
  description: string
  icon: string
  color: string
  tags?: string[]
  inputs: PortDefinition[]
  outputs: PortDefinition[]
  properties: PropertyDefinition[]
}
