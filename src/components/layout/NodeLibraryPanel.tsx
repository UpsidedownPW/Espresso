import { useMemo, useState } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { NODE_DEFINITIONS, NODE_CATEGORIES } from '@/data/node-registry'
import { NodeLibraryItem } from '@/components/library/NodeLibraryItem'
import { cn } from '@/lib/utils'

function matches(def: (typeof NODE_DEFINITIONS)[number], query: string) {
  const q = query.toLowerCase()
  return (
    def.name.toLowerCase().includes(q) ||
    def.description.toLowerCase().includes(q) ||
    def.tags?.some((t) => t.toLowerCase().includes(q))
  )
}

export function NodeLibraryPanel() {
  const [query, setQuery] = useState('')
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    () => new Set(NODE_CATEGORIES),
  )

  const grouped = useMemo(() => {
    const filtered = query.trim()
      ? NODE_DEFINITIONS.filter((d) => matches(d, query))
      : NODE_DEFINITIONS
    return NODE_CATEGORIES.map((category) => ({
      category,
      defs: filtered.filter((d) => d.category === category),
    })).filter((g) => g.defs.length > 0)
  }, [query])

  return (
    <div className="flex h-full flex-col border-r border-border bg-card/40">
      <div className="border-b border-border p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search nodes, tags..."
            className="h-8 pl-7 text-xs"
          />
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-0.5 p-2">
          {grouped.map(({ category, defs }) => {
            // While actively searching, force categories open so matches are
            // visible regardless of their collapsed state.
            const isCollapsed = query.trim()
              ? false
              : collapsedCategories.has(category)
            return (
              <Collapsible
                key={category}
                open={!isCollapsed}
                onOpenChange={(open) =>
                  setCollapsedCategories((prev) => {
                    const next = new Set(prev)
                    if (open) next.delete(category)
                    else next.add(category)
                    return next
                  })
                }
              >
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-sm px-1.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground">
                  <span>
                    {category}{' '}
                    <span className="font-normal normal-case text-muted-foreground/70">
                      ({defs.length})
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'size-3 transition-transform',
                      isCollapsed && '-rotate-90',
                    )}
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-0.5 pb-1.5">
                  {defs.map((def) => (
                    <NodeLibraryItem key={def.id} def={def} />
                  ))}
                </CollapsibleContent>
              </Collapsible>
            )
          })}
          {grouped.length === 0 && (
            <p className="p-4 text-center text-xs text-muted-foreground">
              No nodes match "{query}"
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
