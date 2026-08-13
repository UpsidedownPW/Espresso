import { memo, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { NodeProps } from '@xyflow/react'
import { ExternalLink, Maximize2, Upload } from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { getNodeDefinition } from '@/data/node-registry'
import { getNodeColor } from '@/lib/node-colors'
import { getIcon } from '@/lib/icon-registry'
import { NODE_STATUS_META } from '@/lib/node-status'
import { resolveWiredImage, resolveWiredText } from '@/lib/resolve-wired-input'
import { PortHandle } from './PortHandle'
import { FloatingPanel } from './FloatingPanel'
import type { WorkflowNodeData } from '@/types/workflow'
import { cn } from '@/lib/utils'

const VERAS_ORIGIN = 'https://veras.evolvelab.io'
const VERAS_APP_NAME = 'Espresso'
const DEFAULT_PANEL_SIZE = { width: 820, height: 760 }

interface VerasMessage {
  key?: string
  data?: unknown
}

function VerasNodeComponent({ id, data, selected }: NodeProps) {
  const d = data as unknown as WorkflowNodeData
  const def = getNodeDefinition('veras')
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)

  const [open, setOpen] = useState(false)
  const [registered, setRegistered] = useState(false)
  const [panelPos, setPanelPos] = useState({ x: 0, y: 0 })
  const [panelSize, setPanelSize] = useState(DEFAULT_PANEL_SIZE)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const [imageOpen, setImageOpen] = useState(false)
  const [imagePanelPos, setImagePanelPos] = useState({ x: 0, y: 0 })
  const [imagePanelSize, setImagePanelSize] = useState(DEFAULT_PANEL_SIZE)
  const renderInputRef = useRef<HTMLInputElement>(null)

  const wiredImage = resolveWiredImage(id, 'Image', nodes, edges)
  const wiredImageRef = useRef(wiredImage)
  wiredImageRef.current = wiredImage

  const wiredPrompt = resolveWiredText(id, 'Prompt', nodes, edges)
  const wiredNegativePrompt = resolveWiredText(id, 'Negative Prompt', nodes, edges)

  const lastRender = typeof d.verasLastRender === 'string' ? d.verasLastRender : undefined
  const statusText = typeof d.verasStatusText === 'string' ? d.verasStatusText : undefined

  function openPanel() {
    setPanelPos({ x: Math.max(40, window.innerWidth / 2 - panelSize.width / 2), y: 60 })
    setRegistered(false)
    setOpen(true)
  }

  // Expands the wired input image at whatever size the Veras iframe panel
  // is currently set to, so it's easy to sanity-check at the same scale.
  function openImagePanel() {
    setImagePanelSize(panelSize)
    setImagePanelPos({ x: Math.max(40, window.innerWidth / 2 - panelSize.width / 2), y: 60 })
    setImageOpen(true)
  }

  // Manual fallback for the Render output: the web/iframe SDK only
  // documents messages pulling data FROM the host (registerAppRequest,
  // getImage) — there's no confirmed push-back for a finished render, and
  // testing against the live app showed nothing arrives after a real render
  // completes. Veras does let you download the result from its own toolbar,
  // so this re-uploads that file as the node's Render output.
  function handleImportRender(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updateNodeData(id, {
        status: 'success',
        verasLastRender: reader.result as string,
        verasStatusText: `Render imported: ${file.name}`,
      })
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    if (!open) return

    function handleMessage(event: MessageEvent) {
      if (event.origin !== VERAS_ORIGIN) return
      const msg = event.data as VerasMessage
      if (!msg?.key) return
      const reply = (event.source as Window | null)?.postMessage.bind(event.source)

      if (msg.key === 'registerAppRequest') {
        reply?.({ key: 'registerAppResponse', data: VERAS_APP_NAME }, event.origin)
        updateNodeData(id, { status: 'running', verasStatusText: 'Registered with Veras' })
        setRegistered(true)
      } else if (msg.key === 'getImage') {
        const img = wiredImageRef.current
        if (img) {
          reply?.({ key: 'imagePayload', data: img.dataUrl }, event.origin)
          updateNodeData(id, { verasStatusText: `Sent wired image: ${img.name}` })
        } else {
          updateNodeData(id, {
            status: 'warning',
            verasStatusText: 'Veras asked for an image but nothing is wired into the Image input',
          })
        }
      } else if (typeof msg.data === 'string' && msg.data.startsWith('data:image')) {
        updateNodeData(id, {
          status: 'success',
          verasLastRender: msg.data,
          verasStatusText: `Received result (${msg.key})`,
        })
      } else {
        updateNodeData(id, { verasStatusText: `Event: ${msg.key}` })
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [open, id, updateNodeData])

  // Best-effort prompt sync. There's no documented Veras message key for
  // pushing a prompt in (the SDK sample only covers image capture + app
  // registration) — this is a guess at a plausible shape, sent once the app
  // is registered and again whenever the wired text changes. Harmless if
  // Veras ignores it, but unconfirmed until someone gets past the Chaos
  // login and checks whether it actually populates Veras's prompt fields.
  useEffect(() => {
    if (!open || !registered) return
    iframeRef.current?.contentWindow?.postMessage(
      {
        key: 'setPrompt',
        data: { prompt: wiredPrompt ?? '', negativePrompt: wiredNegativePrompt ?? '' },
      },
      VERAS_ORIGIN,
    )
  }, [open, registered, wiredPrompt, wiredNegativePrompt])

  if (!def) return null

  const color = getNodeColor(d.color ?? def.color)
  const Icon = getIcon(d.icon ?? def.icon)
  const statusMeta = NODE_STATUS_META[d.status] ?? NODE_STATUS_META.ready
  const StatusIcon = statusMeta.icon

  return (
    <>
      <motion.div
        initial={false}
        whileHover={{ y: -1 }}
        className={cn(
          'w-[260px] rounded-xl border bg-card text-card-foreground shadow-sm transition-shadow',
          selected ? 'border-transparent shadow-lg' : 'border-border/80 hover:shadow-md',
        )}
        style={
          selected
            ? { boxShadow: `0 0 0 2px ${color}, 0 0 16px 2px color-mix(in oklab, ${color} 45%, transparent)` }
            : undefined
        }
      >
        <div
          className="flex items-center gap-2 rounded-t-xl border-b border-border/60 px-3 py-2"
          style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}
        >
          <div
            className="flex size-5 shrink-0 items-center justify-center rounded-md"
            style={{ background: `color-mix(in oklab, ${color} 30%, transparent)` }}
          >
            <Icon className="size-3" style={{ color }} />
          </div>
          <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
            {d.name ?? def.name}
          </span>
          <StatusIcon
            className={cn('size-3.5', statusMeta.spin && 'animate-spin')}
            style={{ color: statusMeta.color }}
          />
        </div>

        <p className="border-b border-border/40 px-3 py-1.5 text-[10px] leading-snug text-muted-foreground">
          Live AI rendering via EvolveLAB Veras.
        </p>

        <div className="flex justify-between border-b border-border/40 py-1">
          <div className="flex-1">
            {def.inputs.map((port) => (
              <PortHandle key={port.name} port={port} direction="input" />
            ))}
          </div>
          <div className="flex-1">
            {def.outputs.map((port) => (
              <PortHandle key={port.name} port={port} direction="output" />
            ))}
          </div>
        </div>

        <div className="space-y-2 px-3 py-2.5">
          {wiredImage ? (
            <button
              type="button"
              onClick={openImagePanel}
              className="nodrag group relative block w-full overflow-hidden rounded-md border border-border/60"
            >
              <img
                src={wiredImage.dataUrl}
                alt={wiredImage.name}
                className="h-24 w-full object-cover"
              />
              <span className="block truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                {wiredImage.name}
              </span>
              <span className="absolute right-1 top-1 rounded bg-background/80 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="size-3" />
              </span>
            </button>
          ) : (
            <p className="rounded-md border border-dashed border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
              No image wired in yet — connect a Load Image node to the Image input.
            </p>
          )}

          {(wiredPrompt || wiredNegativePrompt) && (
            <div className="space-y-1 rounded-md border border-border/60 bg-muted/30 p-1.5 text-[10px] text-muted-foreground">
              {wiredPrompt && (
                <p className="truncate">
                  <span className="text-foreground/70">Prompt:</span> {wiredPrompt}
                </p>
              )}
              {wiredNegativePrompt && (
                <p className="truncate">
                  <span className="text-foreground/70">Negative:</span> {wiredNegativePrompt}
                </p>
              )}
            </div>
          )}

          <input
            ref={renderInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImportRender}
          />
          {lastRender ? (
            <button
              type="button"
              onClick={() => renderInputRef.current?.click()}
              className="nodrag group relative block w-full overflow-hidden rounded-md border border-border/60"
            >
              <img
                src={lastRender}
                alt="Veras render"
                className="h-24 w-full object-cover"
              />
              <span className="block truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
                Render (click to replace)
              </span>
              <span className="absolute right-1 top-1 rounded bg-background/80 p-1 opacity-0 transition-opacity group-hover:opacity-100">
                <Upload className="size-3" />
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => renderInputRef.current?.click()}
              className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              <Upload className="size-3" />
              Import render (download it in Veras, then upload here)
            </button>
          )}

          {statusText && (
            <p className="truncate text-[10px] text-muted-foreground">{statusText}</p>
          )}

          <button
            type="button"
            onClick={openPanel}
            className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted"
          >
            <ExternalLink className="size-3" />
            Open Veras
          </button>
        </div>
      </motion.div>

      {open && (
        <FloatingPanel
          title="Veras"
          position={panelPos}
          size={panelSize}
          onPositionChange={setPanelPos}
          onSizeChange={setPanelSize}
          onClose={() => setOpen(false)}
          minWidth={420}
          minHeight={360}
        >
          <iframe
            ref={iframeRef}
            title="Veras"
            src={VERAS_ORIGIN}
            className="size-full"
            style={{ border: 0 }}
          />
        </FloatingPanel>
      )}

      {imageOpen && wiredImage && (
        <FloatingPanel
          title={wiredImage.name}
          position={imagePanelPos}
          size={imagePanelSize}
          onPositionChange={setImagePanelPos}
          onSizeChange={setImagePanelSize}
          onClose={() => setImageOpen(false)}
          minWidth={240}
          minHeight={200}
        >
          <div className="flex size-full items-center justify-center bg-black/20 p-2">
            <img
              src={wiredImage.dataUrl}
              alt={wiredImage.name}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        </FloatingPanel>
      )}
    </>
  )
}

export const VerasNode = memo(VerasNodeComponent)
