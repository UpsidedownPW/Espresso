import type { FlowEdge } from '@/types/flow'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { NODE_COLOR_NAMES, getNodeColor } from '@/lib/node-colors'
import type { EdgeType } from '@/types/workflow'
import { cn } from '@/lib/utils'

const EDGE_TYPE_OPTIONS: { label: string; value: EdgeType }[] = [
  { label: 'Bezier', value: 'bezier' },
  { label: 'Straight', value: 'straight' },
  { label: 'Step', value: 'step' },
]

export function EdgeInspector({ edge }: { edge: FlowEdge }) {
  const updateEdgeData = useWorkflowStore((s) => s.updateEdgeData)
  const data = edge.data ?? {}

  return (
    <div className="space-y-4 overflow-y-auto px-3 py-2.5">
      <div className="space-y-1.5">
        <Label className="text-[11px] text-muted-foreground">Label</Label>
        <Input
          className="h-8 text-sm"
          placeholder="Edge label..."
          value={data.label ?? ''}
          onChange={(e) => updateEdgeData(edge.id, { label: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[11px] text-muted-foreground">Type</Label>
        <Select
          value={data.edgeType ?? 'bezier'}
          onValueChange={(v) => updateEdgeData(edge.id, { edgeType: v })}
        >
          <SelectTrigger className="h-8 w-full text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EDGE_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between">
        <Label className="text-[11px] text-muted-foreground">Animated</Label>
        <Switch
          checked={Boolean(data.animated)}
          onCheckedChange={(v) => updateEdgeData(edge.id, { animated: v })}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-[11px] text-muted-foreground">Color</Label>
        <div className="flex flex-wrap gap-1.5">
          {NODE_COLOR_NAMES.map((name) => {
            const hex = getNodeColor(name)
            return (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => updateEdgeData(edge.id, { color: hex })}
                className={cn(
                  'size-5 rounded-full ring-offset-2 ring-offset-background transition-all hover:scale-110',
                  data.color === hex && 'ring-2 ring-ring',
                )}
                style={{ background: hex }}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
