import type { PropertyDefinition } from '@/types/node-definition'

export function defaultValueFor(prop: PropertyDefinition): unknown {
  if (prop.defaultValue !== undefined) return prop.defaultValue
  switch (prop.type) {
    case 'toggle':
      return false
    case 'number':
    case 'slider':
      return prop.min ?? 0
    case 'dropdown':
      return prop.options?.[0]?.value ?? ''
    case 'json':
      return {}
    default:
      return ''
  }
}

export function buildDefaultValues(
  properties: PropertyDefinition[],
): Record<string, unknown> {
  const values: Record<string, unknown> = {}
  for (const prop of properties) {
    values[prop.key] = defaultValueFor(prop)
  }
  return values
}
