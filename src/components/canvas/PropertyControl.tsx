import { useRef, useState } from 'react'
import { ChevronDown, ChevronRight, ImagePlus, Upload } from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import type { PropertyDefinition } from '@/types/node-definition'
import { cn } from '@/lib/utils'

interface PropertyControlProps {
  property: PropertyDefinition
  value: unknown
  onChange: (value: unknown) => void
}

/** 'file' property values: legacy plain filename string, or name+data URL. */
export type FileValue = string | { name: string; dataUrl: string } | undefined

function estimateTokens(text: string): number {
  if (!text.trim()) return 0
  return Math.max(1, Math.round(text.trim().split(/\s+/).length * 1.3))
}

export function PropertyControl({
  property,
  value,
  onChange,
}: PropertyControlProps) {
  const [jsonExpanded, setJsonExpanded] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  switch (property.type) {
    case 'textarea': {
      const text = typeof value === 'string' ? value : ''
      const isPromptLike =
        property.key.toLowerCase().includes('prompt') ||
        property.label.toLowerCase().includes('prompt')
      return (
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <Textarea
            className="nodrag nowheel min-h-16 resize-y text-xs"
            placeholder={property.placeholder}
            value={text}
            onChange={(e) => onChange(e.target.value)}
          />
          {isPromptLike && (
            <div className="flex justify-end gap-2 text-[10px] text-muted-foreground">
              <span>{text.length} chars</span>
              <span>·</span>
              <span>~{estimateTokens(text)} tokens</span>
            </div>
          )}
        </div>
      )
    }
    case 'text': {
      const text = typeof value === 'string' ? value : ''
      return (
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <Input
            className="nodrag h-7 text-xs"
            placeholder={property.placeholder}
            value={text}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )
    }
    case 'number': {
      const num = typeof value === 'number' ? value : Number(value) || 0
      return (
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <Input
            type="number"
            className="nodrag h-7 text-xs"
            min={property.min}
            max={property.max}
            step={property.step ?? 1}
            value={num}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </div>
      )
    }
    case 'slider': {
      const num = typeof value === 'number' ? value : Number(value) || 0
      return (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] text-muted-foreground">
              {property.label}
            </Label>
            <span className="font-mono text-[10px] text-foreground/70">
              {num}
            </span>
          </div>
          <Slider
            className="nodrag"
            min={property.min ?? 0}
            max={property.max ?? 1}
            step={property.step ?? 0.01}
            value={[num]}
            onValueChange={([v]) => onChange(v)}
          />
        </div>
      )
    }
    case 'toggle': {
      const bool = Boolean(value)
      return (
        <div className="flex items-center justify-between">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <Switch
            className="nodrag"
            checked={bool}
            onCheckedChange={onChange}
          />
        </div>
      )
    }
    case 'dropdown': {
      const str = typeof value === 'string' ? value : ''
      return (
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <Select value={str} onValueChange={onChange}>
            <SelectTrigger className="nodrag h-7 w-full text-xs">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {property.options?.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    }
    case 'file': {
      const fileValue = value as FileValue
      const fileName =
        typeof fileValue === 'string' ? fileValue : (fileValue?.name ?? '')
      const dataUrl =
        typeof fileValue === 'object' ? fileValue?.dataUrl : undefined
      return (
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">
            {property.label}
          </Label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              const reader = new FileReader()
              reader.onload = () => {
                onChange({ name: file.name, dataUrl: reader.result as string })
              }
              reader.readAsDataURL(file)
            }}
          />
          {dataUrl ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="nodrag block w-full overflow-hidden rounded-md border border-border"
            >
              <img
                src={dataUrl}
                alt={fileName}
                className="h-24 w-full object-cover"
              />
              <span className="block truncate border-t border-border bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                {fileName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                'nodrag flex h-16 w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-[10px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground',
              )}
            >
              {fileName ? (
                <>
                  <ImagePlus className="size-4" />
                  <span className="max-w-full truncate px-2">{fileName}</span>
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  <span>Drop image or click to upload</span>
                </>
              )}
            </button>
          )}
        </div>
      )
    }
    case 'json': {
      const json = typeof value === 'object' ? value : {}
      return (
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setJsonExpanded((v) => !v)}
            className="nodrag flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            {jsonExpanded ? (
              <ChevronDown className="size-3" />
            ) : (
              <ChevronRight className="size-3" />
            )}
            {property.label}
          </button>
          {jsonExpanded && (
            <pre className="nowheel max-h-40 overflow-auto rounded-md bg-muted/60 p-2 text-[10px] leading-tight">
              {JSON.stringify(json, null, 2)}
            </pre>
          )}
        </div>
      )
    }
    default:
      return null
  }
}
