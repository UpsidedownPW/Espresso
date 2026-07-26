import { Handle, Position } from '@xyflow/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { getPortTypeMeta } from '@/lib/port-types'
import type { PortDefinition } from '@/types/node-definition'
import { cn } from '@/lib/utils'

interface PortHandleProps {
  port: PortDefinition
  direction: 'input' | 'output'
}

export function PortHandle({ port, direction }: PortHandleProps) {
  const meta = getPortTypeMeta(port.type)
  const Icon = meta.icon
  const isInput = direction === 'input'

  return (
    <div
      className={cn(
        'relative flex items-center gap-1.5 px-2.5 py-1 text-[11px] leading-none',
        isInput ? 'justify-start' : 'justify-end',
      )}
    >
      <Handle
        type={isInput ? 'target' : 'source'}
        position={isInput ? Position.Left : Position.Right}
        id={port.name}
        className="!h-2.5 !w-2.5 !border-2 !border-background transition-transform hover:!scale-125"
        style={{ background: meta.color }}
      />
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <span
            className={cn(
              'flex min-w-0 items-center gap-1.5',
              isInput ? 'flex-row' : 'flex-row-reverse',
            )}
          >
            <Icon className="size-3 shrink-0" style={{ color: meta.color }} />
            <span className="truncate text-foreground/80">{port.name}</span>
          </span>
        </TooltipTrigger>
        <TooltipContent side={isInput ? 'left' : 'right'}>
          <span className="font-medium">{port.name}</span>
          <span className="text-muted-foreground"> · {meta.label}</span>
        </TooltipContent>
      </Tooltip>
    </div>
  )
}
