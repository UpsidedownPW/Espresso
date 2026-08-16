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

// Higher is a better match. 0 means no match.
function matchScore(def: (typeof NODE_DEFINITIONS)[number], query: string) {
  const q = query.toLowerCase()
  const name = def.name.toLowerCase()
  if (name === q) return 100
  if (name.startsWith(q)) return 90
  if (name.includes(q)) return 70
  if (def.tags?.some((t) => t.toLowerCase() === q)) return 60
  if (def.tags?.some((t) => t.toLowerCase().includes(q))) return 50
  if (def.description.toLowerCase().includes(q)) return 30
  return 0
}

export function NodeLibraryPanel() {
  const [query, setQuery] = useState('')
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(
    () => new Set(NODE_CATEGORIES),
  )

  const isSearching = query.trim().length > 0

  // While searching, results are ranked by match quality and shown as a
  // single flat list so the best match (e.g. an exact name hit) surfaces
  // first regardless of which category it lives in.
  const searchResults = useMemo(() => {
    if (!isSearching) return []
    return NODE_DEFINITIONS.map((d) => ({ def: d, score: matchScore(d, query) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.def.name.localeCompare(b.def.name))
      .map((r) => r.def)
  }, [query, isSearching])

  const grouped = useMemo(() => {
    if (isSearching) return []
    return NODE_CATEGORIES.map((category) => ({
      category,
      defs: NODE_DEFINITIONS.filter((d) => d.category === category),
    })).filter((g) => g.defs.length > 0)
  }, [isSearching])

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
          {isSearching &&
            searchResults.map((def) => (
              <NodeLibraryItem key={def.id} def={def} />
            ))}
          {!isSearching &&
            grouped.map(({ category, defs }) => {
              const isCollapsed = collapsedCategories.has(category)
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
          {isSearching && searchResults.length === 0 && (
            <p className="p-4 text-center text-xs text-muted-foreground">
              No nodes match "{query}"
            </p>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
