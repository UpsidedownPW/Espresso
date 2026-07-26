import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useUIStore } from '@/store/useUIStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { NODE_DEFINITIONS, NODE_CATEGORIES } from '@/data/node-registry'
import { getIcon } from '@/lib/icon-registry'
import { getNodeColor } from '@/lib/node-colors'

export function CommandSearch() {
  const open = useUIStore((s) => s.commandPaletteOpen)
  const setOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const pendingAddPosition = useUIStore((s) => s.pendingAddPosition)
  const setPendingAddPosition = useUIStore((s) => s.setPendingAddPosition)
  const addNodeFromDefinition = useWorkflowStore(
    (s) => s.addNodeFromDefinition,
  )

  const handleSelect = (definitionId: string) => {
    const def = NODE_DEFINITIONS.find((d) => d.id === definitionId)
    if (!def) return
    const position = pendingAddPosition ?? {
      x: 200 + Math.random() * 200,
      y: 150 + Math.random() * 200,
    }
    addNodeFromDefinition(def, position)
    setPendingAddPosition(null)
    setOpen(false)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (!v) setPendingAddPosition(null)
      }}
      title="Search Nodes"
      description="Search nodes by name, description, or tag"
    >
      <CommandInput placeholder="Search nodes..." />
      <CommandList>
        <CommandEmpty>No nodes found.</CommandEmpty>
        {NODE_CATEGORIES.map((category) => {
          const defs = NODE_DEFINITIONS.filter((d) => d.category === category)
          if (defs.length === 0) return null
          return (
            <CommandGroup key={category} heading={category}>
              {defs.map((def) => {
                const Icon = getIcon(def.icon)
                const color = getNodeColor(def.color)
                return (
                  <CommandItem
                    key={def.id}
                    value={`${def.name} ${def.description} ${def.tags?.join(' ') ?? ''}`}
                    onSelect={() => handleSelect(def.id)}
                  >
                    <Icon className="size-4" style={{ color }} />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{def.name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {def.description}
                      </span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )
        })}
      </CommandList>
    </CommandDialog>
  )
}
