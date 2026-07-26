/** Maps a node definition's named color to CSS color values used for header tinting. */
export const NODE_COLOR_MAP: Record<string, string> = {
  purple: '#a855f7',
  blue: '#3b82f6',
  green: '#22c55e',
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  pink: '#ec4899',
  teal: '#14b8a6',
  gray: '#6b7280',
  indigo: '#6366f1',
  cyan: '#06b6d4',
  amber: '#f59e0b',
}

export function getNodeColor(name: string | undefined): string {
  if (!name) return NODE_COLOR_MAP.gray
  return NODE_COLOR_MAP[name] ?? NODE_COLOR_MAP.gray
}

export const NODE_COLOR_NAMES = Object.keys(NODE_COLOR_MAP)
