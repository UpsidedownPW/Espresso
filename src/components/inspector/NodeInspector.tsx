import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { FlowNode } from '@/types/flow'
import type { WorkflowNodeData } from '@/types/workflow'
import { getNodeDefinition } from '@/data/node-registry'
import { getNodeColor, NODE_COLOR_NAMES } from '@/lib/node-colors'
import { getIcon, ICON_REGISTRY } from '@/lib/icon-registry'
import { getPortTypeMeta } from '@/lib/port-types'
import { NODE_STATUS_META, NODE_STATUS_OPTIONS } from '@/lib/node-status'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PropertyControl } from '@/components/canvas/PropertyControl'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-border/60 py-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
      >
        {open ? (
          <ChevronDown className="size-3" />
        ) : (
          <ChevronRight className="size-3" />
        )}
        {title}
      </button>
      {open && <div className="mt-2 space-y-2.5">{children}</div>}
    </div>
  )
}

export function NodeInspector({ node }: { node: FlowNode }) {
  const d = node.data as WorkflowNodeData
  const def = getNodeDefinition(d.definitionId)
  const renameNode = useWorkflowStore((s) => s.renameNode)
  const setNodeNotes = useWorkflowStore((s) => s.setNodeNotes)
  const setNodeColor = useWorkflowStore((s) => s.setNodeColor)
  const setNodeIcon = useWorkflowStore((s) => s.setNodeIcon)
  const setNodeStatus = useWorkflowStore((s) => s.setNodeStatus)
  const setNodePropertyValue = useWorkflowStore((s) => s.setNodePropertyValue)
  const toggleNodeDisabled = useWorkflowStore((s) => s.toggleNodeDisabled)
  const toggleNodeCollapsed = useWorkflowStore((s) => s.toggleNodeCollapsed)

  if (!def) {
    return (
      <p className="p-3 text-xs text-destructive">
        Unknown node definition: {d.definitionId}
      </p>
    )
  }

  const color = getNodeColor(d.color ?? def.color)

  return (
    <div className="flex h-full flex-col overflow-y-auto px-3">
      <div className="space-y-2 py-2.5">
        <Label className="text-[11px] text-muted-foreground">Name</Label>
        <Input
          className="h-8 text-sm"
          value={d.name ?? def.name}
          onChange={(e) => renameNode(node.id, e.target.value)}
        />
        <p className="text-[11px] leading-snug text-muted-foreground">
          {def.description}
        </p>
      </div>

      <Separator />

      {def.properties.length > 0 && (
        <Section title="Properties">
          {def.properties.map((prop) => (
            <PropertyControl
              key={prop.key}
              property={prop}
              value={d.values?.[prop.key]}
              onChange={(value) =>
                setNodePropertyValue(node.id, prop.key, value)
              }
            />
          ))}
        </Section>
      )}

      {(def.inputs.length > 0 || def.outputs.length > 0) && (
        <Section title="Ports">
          {def.inputs.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] text-muted-foreground">
                Inputs
              </div>
              <div className="flex flex-wrap gap-1.5">
                {def.inputs.map((p) => {
                  const meta = getPortTypeMeta(p.type)
                  return (
                    <span
                      key={p.name}
                      className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px]"
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ background: meta.color }}
                      />
                      {p.name}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
          {def.outputs.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] text-muted-foreground">
                Outputs
              </div>
              <div className="flex flex-wrap gap-1.5">
                {def.outputs.map((p) => {
                  const meta = getPortTypeMeta(p.type)
                  return (
                    <span
                      key={p.name}
                      className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px]"
                    >
                      <span
                        className="size-1.5 rounded-full"
                        style={{ background: meta.color }}
                      />
                      {p.name}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </Section>
      )}

      <Section title="Appearance">
        <div>
          <Label className="mb-1.5 block text-[11px] text-muted-foreground">
            Color
          </Label>
          <div className="flex flex-wrap gap-1.5">
            {NODE_COLOR_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => setNodeColor(node.id, name)}
                className={cn(
                  'size-5 rounded-full ring-offset-2 ring-offset-background transition-all hover:scale-110',
                  (d.color ?? def.color) === name && 'ring-2 ring-ring',
                )}
                style={{ background: getNodeColor(name) }}
              />
            ))}
          </div>
        </div>
        <div>
          <Label className="mb-1.5 block text-[11px] text-muted-foreground">
            Icon
          </Label>
          <Select
            value={d.icon ?? def.icon}
            onValueChange={(v) => setNodeIcon(node.id, v)}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(ICON_REGISTRY).map((key) => {
                const Icon = getIcon(key)
                return (
                  <SelectItem key={key} value={key}>
                    <Icon className="size-3.5" style={{ color }} />
                    {key}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </Section>

      <Section title="Node Notes" defaultOpen={false}>
        <Textarea
          className="min-h-20 text-xs"
          placeholder="Add notes about this node..."
          value={d.notes ?? ''}
          onChange={(e) => setNodeNotes(node.id, e.target.value)}
        />
      </Section>

      <Section title="Advanced Settings" defaultOpen={false}>
        <div>
          <Label className="mb-1.5 block text-[11px] text-muted-foreground">
            Status (preview)
          </Label>
          <Select
            value={d.status}
            onValueChange={(v) => setNodeStatus(node.id, v as WorkflowNodeData['status'])}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NODE_STATUS_OPTIONS.map((status) => {
                const meta = NODE_STATUS_META[status]
                return (
                  <SelectItem key={status} value={status}>
                    <meta.icon
                      className="size-3.5"
                      style={{ color: meta.color }}
                    />
                    {meta.label}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-[11px] text-muted-foreground">
            Disabled
          </Label>
          <Switch
            checked={Boolean(d.disabled)}
            onCheckedChange={() => toggleNodeDisabled(node.id)}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-[11px] text-muted-foreground">
            Collapsed
          </Label>
          <Switch
            checked={Boolean(d.collapsed)}
            onCheckedChange={() => toggleNodeCollapsed(node.id)}
          />
        </div>
      </Section>

      <Section title="JSON View" defaultOpen={false}>
        <pre className="max-h-64 overflow-auto rounded-md bg-muted/60 p-2 text-[10px] leading-tight">
          {JSON.stringify({ id: node.id, ...d }, null, 2)}
        </pre>
      </Section>

      <div className="h-4" />
    </div>
  )
}
