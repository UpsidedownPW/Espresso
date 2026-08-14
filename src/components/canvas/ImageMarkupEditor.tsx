import { useEffect, useRef, useState } from 'react'
import {
  Canvas,
  Ellipse,
  FabricImage,
  Group,
  Line,
  PencilBrush,
  Rect,
  Textbox,
  Triangle,
  type FabricObject,
  type TPointerEventInfo,
  type TPointerEvent,
} from 'fabric'
import {
  ArrowUpRight,
  Circle,
  Eraser,
  Minus,
  MousePointer2,
  Paintbrush,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { ResolvedImage } from '@/lib/resolve-wired-input'

type Tool = 'select' | 'rectangle' | 'ellipse' | 'line' | 'arrow' | 'freehand' | 'text'

const TOOLS: { id: Tool; label: string; icon: typeof Square }[] = [
  { id: 'select', label: 'Select / Move', icon: MousePointer2 },
  { id: 'rectangle', label: 'Rectangle', icon: Square },
  { id: 'ellipse', label: 'Ellipse', icon: Circle },
  { id: 'line', label: 'Line', icon: Minus },
  { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
  { id: 'freehand', label: 'Freehand', icon: Paintbrush },
  { id: 'text', label: 'Text callout', icon: Type },
]

const STROKE_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ffffff', '#111827']

interface ImageMarkupEditorProps {
  nodeId: string
  sourceImage: ResolvedImage
  initialNotes?: string
  onClose: () => void
}

export function ImageMarkupEditor({
  nodeId,
  sourceImage,
  initialNotes,
  onClose,
}: ImageMarkupEditorProps) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)

  const stageRef = useRef<HTMLDivElement>(null)
  const canvasElRef = useRef<HTMLCanvasElement>(null)
  const fabricRef = useRef<Canvas | null>(null)
  const exportMultiplierRef = useRef(1)

  const drawingObjectRef = useRef<FabricObject | null>(null)
  const startPointRef = useRef({ x: 0, y: 0 })

  const historyRef = useRef<string[]>([])
  const historyIndexRef = useRef(-1)
  const restoringRef = useRef(false)

  const [tool, setTool] = useState<Tool>('select')
  const [color, setColor] = useState('#ef4444')
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [notes, setNotes] = useState(initialNotes ?? '')
  const [ready, setReady] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const toolRef = useRef(tool)
  const colorRef = useRef(color)
  const strokeWidthRef = useRef(strokeWidth)
  toolRef.current = tool
  colorRef.current = color
  strokeWidthRef.current = strokeWidth

  function refreshHistoryButtons() {
    setCanUndo(historyIndexRef.current > 0)
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1)
  }

  function pushHistory() {
    const canvas = fabricRef.current
    if (!canvas || restoringRef.current) return
    const json = JSON.stringify(canvas.toJSON())
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1)
    historyRef.current.push(json)
    historyIndexRef.current = historyRef.current.length - 1
    refreshHistoryButtons()
  }

  function loadHistory(index: number) {
    const canvas = fabricRef.current
    const json = historyRef.current[index]
    if (!canvas || !json) return
    restoringRef.current = true
    canvas.loadFromJSON(JSON.parse(json)).then(() => {
      canvas.renderAll()
      restoringRef.current = false
      historyIndexRef.current = index
      refreshHistoryButtons()
    })
  }

  function undo() {
    if (historyIndexRef.current <= 0) return
    loadHistory(historyIndexRef.current - 1)
  }

  function redo() {
    if (historyIndexRef.current >= historyRef.current.length - 1) return
    loadHistory(historyIndexRef.current + 1)
  }

  function deleteSelected() {
    const canvas = fabricRef.current
    if (!canvas) return
    const active = canvas.getActiveObjects()
    if (active.length === 0) return
    active.forEach((obj) => canvas.remove(obj))
    canvas.discardActiveObject()
    canvas.requestRenderAll()
    pushHistory()
  }

  function clearAll() {
    const canvas = fabricRef.current
    if (!canvas) return
    canvas.getObjects().forEach((obj) => canvas.remove(obj))
    canvas.discardActiveObject()
    canvas.requestRenderAll()
    pushHistory()
  }

  function finalizeArrow(canvas: Canvas, line: Line) {
    const x1 = line.x1 ?? 0
    const y1 = line.y1 ?? 0
    const x2 = line.x2 ?? 0
    const y2 = line.y2 ?? 0
    const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + 90
    const headSize = Math.max(10, strokeWidthRef.current * 4)
    const head = new Triangle({
      left: x2,
      top: y2,
      originX: 'center',
      originY: 'center',
      width: headSize,
      height: headSize,
      fill: colorRef.current,
      angle,
    })
    canvas.remove(line)
    const group = new Group([line, head])
    canvas.add(group)
  }

  // One-time setup: create the Fabric canvas, load the wired-in image as a
  // locked background sized to fit the panel, and wire up drag-to-draw tools.
  // Runs once per editor session — sourceImage doesn't change while the
  // editor stays open (the node hides the panel if the wire is removed).
  useEffect(() => {
    const canvasEl = canvasElRef.current
    const stage = stageRef.current
    if (!canvasEl || !stage) return

    let disposed = false
    const canvas = new Canvas(canvasEl, { preserveObjectStacking: true })
    fabricRef.current = canvas

    const maxW = Math.max(320, stage.clientWidth - 16)
    const maxH = Math.max(240, stage.clientHeight - 16)

    FabricImage.fromURL(sourceImage.dataUrl, { crossOrigin: 'anonymous' }).then((img) => {
      if (disposed) return
      const naturalW = img.width || 1
      const naturalH = img.height || 1
      const scale = Math.min(1, maxW / naturalW, maxH / naturalH)
      const dispW = Math.round(naturalW * scale)
      const dispH = Math.round(naturalH * scale)
      exportMultiplierRef.current = dispW > 0 ? naturalW / dispW : 1

      canvas.setDimensions({ width: dispW, height: dispH })
      img.set({
        left: 0,
        top: 0,
        originX: 'left',
        originY: 'top',
        scaleX: dispW / naturalW,
        scaleY: dispH / naturalH,
        selectable: false,
        evented: false,
      })
      canvas.backgroundImage = img
      canvas.renderAll()
      setReady(true)
      pushHistory()
    })

    function handleMouseDown(opt: TPointerEventInfo<TPointerEvent>) {
      const activeTool = toolRef.current
      if (activeTool === 'select' || activeTool === 'freehand') return
      const p = opt.scenePoint
      startPointRef.current = { x: p.x, y: p.y }

      if (activeTool === 'rectangle') {
        const rect = new Rect({
          left: p.x,
          top: p.y,
          originX: 'left',
          originY: 'top',
          width: 0,
          height: 0,
          fill: 'transparent',
          stroke: colorRef.current,
          strokeWidth: strokeWidthRef.current,
        })
        canvas.add(rect)
        drawingObjectRef.current = rect
      } else if (activeTool === 'ellipse') {
        const ellipse = new Ellipse({
          left: p.x,
          top: p.y,
          originX: 'left',
          originY: 'top',
          rx: 0,
          ry: 0,
          fill: 'transparent',
          stroke: colorRef.current,
          strokeWidth: strokeWidthRef.current,
        })
        canvas.add(ellipse)
        drawingObjectRef.current = ellipse
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        const line = new Line([p.x, p.y, p.x, p.y], {
          stroke: colorRef.current,
          strokeWidth: strokeWidthRef.current,
        })
        canvas.add(line)
        drawingObjectRef.current = line
      } else if (activeTool === 'text') {
        const textbox = new Textbox('Note', {
          left: p.x,
          top: p.y,
          originX: 'left',
          originY: 'top',
          fontSize: Math.max(14, strokeWidthRef.current * 5),
          fill: colorRef.current,
          width: 180,
        })
        canvas.add(textbox)
        canvas.setActiveObject(textbox)
        textbox.enterEditing()
        textbox.selectAll()
        canvas.requestRenderAll()
        pushHistory()
      }
    }

    function handleMouseMove(opt: TPointerEventInfo<TPointerEvent>) {
      const activeTool = toolRef.current
      const obj = drawingObjectRef.current
      if (!obj) return
      const p = opt.scenePoint
      const start = startPointRef.current

      if (activeTool === 'rectangle') {
        obj.set({
          left: Math.min(start.x, p.x),
          top: Math.min(start.y, p.y),
          width: Math.abs(p.x - start.x),
          height: Math.abs(p.y - start.y),
        })
      } else if (activeTool === 'ellipse') {
        obj.set({
          left: Math.min(start.x, p.x),
          top: Math.min(start.y, p.y),
          rx: Math.abs(p.x - start.x) / 2,
          ry: Math.abs(p.y - start.y) / 2,
        })
      } else if (activeTool === 'line' || activeTool === 'arrow') {
        canvas.remove(obj)
        const line = new Line([start.x, start.y, p.x, p.y], {
          stroke: colorRef.current,
          strokeWidth: strokeWidthRef.current,
        })
        canvas.add(line)
        drawingObjectRef.current = line
        canvas.requestRenderAll()
        return
      }
      canvas.requestRenderAll()
    }

    function handleMouseUp() {
      const activeTool = toolRef.current
      const obj = drawingObjectRef.current
      if (!obj) return
      obj.setCoords()
      if (activeTool === 'arrow') {
        finalizeArrow(canvas, obj as Line)
      }
      drawingObjectRef.current = null
      canvas.requestRenderAll()
      pushHistory()
    }

    function handlePathCreated() {
      pushHistory()
    }

    function handleObjectModified() {
      pushHistory()
    }

    canvas.on('mouse:down', handleMouseDown)
    canvas.on('mouse:move', handleMouseMove)
    canvas.on('mouse:up', handleMouseUp)
    canvas.on('path:created', handlePathCreated)
    canvas.on('object:modified', handleObjectModified)

    return () => {
      disposed = true
      canvas.dispose()
      fabricRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the active tool's interaction mode in sync (selection vs. drag-to-draw
  // vs. freehand brush). skipTargetFind makes existing objects transparent to
  // hit-testing while a drawing tool is active, so clicks always start a new
  // shape instead of grabbing whatever's underneath.
  useEffect(() => {
    const canvas = fabricRef.current
    if (!canvas) return
    canvas.isDrawingMode = tool === 'freehand'
    if (tool === 'freehand') {
      const brush = new PencilBrush(canvas)
      brush.color = color
      brush.width = strokeWidth
      canvas.freeDrawingBrush = brush
    }
    canvas.selection = tool === 'select'
    canvas.skipTargetFind = tool !== 'select'
    canvas.defaultCursor = tool === 'select' ? 'default' : 'crosshair'
    canvas.requestRenderAll()
  }, [tool, color, strokeWidth])

  function handleApply(close: boolean) {
    const canvas = fabricRef.current
    if (!canvas) return
    canvas.discardActiveObject()
    canvas.requestRenderAll()
    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: exportMultiplierRef.current || 1,
    })
    updateNodeData(nodeId, {
      markupAnnotatedImage: dataUrl,
      markupNotes: notes,
      status: 'success',
    })
    if (close) onClose()
  }

  return (
    <div className="flex size-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/60 px-2.5 py-2">
        {TOOLS.map(({ id, label, icon: ToolIcon }) => (
          <Button
            key={id}
            type="button"
            title={label}
            variant={tool === id ? 'secondary' : 'outline'}
            size="icon-sm"
            className="nodrag"
            onClick={() => setTool(id)}
          >
            <ToolIcon className="size-3.5" />
          </Button>
        ))}

        <div className="mx-1 h-5 w-px bg-border" />

        <div className="flex items-center gap-1">
          {STROKE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              title={c}
              onClick={() => setColor(c)}
              className={cn(
                'nodrag size-5 rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-110',
                color === c && 'ring-2 ring-ring',
              )}
              style={{ background: c, border: c === '#ffffff' ? '1px solid var(--border)' : undefined }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="nodrag size-5 cursor-pointer rounded border border-border bg-transparent p-0"
            title="Custom color"
          />
        </div>

        <div className="mx-1 h-5 w-px bg-border" />

        <label className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          Width
          <input
            type="range"
            min={1}
            max={16}
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="nodrag w-16"
          />
          <span className="w-4 text-right">{strokeWidth}</span>
        </label>

        <div className="mx-1 h-5 w-px bg-border" />

        <Button type="button" variant="outline" size="icon-sm" className="nodrag" disabled={!canUndo} onClick={undo} title="Undo">
          <Undo2 className="size-3.5" />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" className="nodrag" disabled={!canRedo} onClick={redo} title="Redo">
          <Redo2 className="size-3.5" />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" className="nodrag" onClick={deleteSelected} title="Delete selected">
          <Trash2 className="size-3.5" />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" className="nodrag" onClick={clearAll} title="Clear all markup">
          <Eraser className="size-3.5" />
        </Button>
      </div>

      <div
        ref={stageRef}
        className="nowheel relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-black/20 p-2"
      >
        {!ready && (
          <p className="absolute text-xs text-muted-foreground">Loading image…</p>
        )}
        <canvas ref={canvasElRef} />
      </div>

      <div className="shrink-0 space-y-1.5 border-t border-border/60 px-2.5 py-2">
        <label className="text-[10px] font-medium text-muted-foreground">
          Notes for the AI — what should be done to this image?
        </label>
        <Textarea
          className="nodrag min-h-16 text-xs"
          placeholder="e.g. Replace the sign on the circled wall with a neon logo, and lighten the shadowed area on the left."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border/60 px-2.5 py-2">
        <Button type="button" variant="outline" size="sm" className="nodrag" onClick={onClose}>
          Close
        </Button>
        <Button type="button" variant="secondary" size="sm" className="nodrag" onClick={() => handleApply(false)}>
          Apply
        </Button>
        <Button type="button" size="sm" className="nodrag" onClick={() => handleApply(true)}>
          Apply &amp; Close
        </Button>
      </div>
    </div>
  )
}
