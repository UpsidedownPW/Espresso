import { useState, type ReactNode, type MouseEvent as ReactMouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Point {
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

interface FloatingPanelProps {
  title: string
  position: Point
  size: Size
  onPositionChange: (position: Point) => void
  onSizeChange: (size: Size) => void
  onClose: () => void
  minWidth?: number
  minHeight?: number
  children: ReactNode
}

/** Draggable, resizable, portal-rendered overlay — used by any node that needs
 * a canvas-independent floating surface (e.g. an embedded iframe or a large
 * preview). Lives outside React Flow's zoom/pan transform. */
export function FloatingPanel({
  title,
  position,
  size,
  onPositionChange,
  onSizeChange,
  onClose,
  minWidth = 320,
  minHeight = 240,
  children,
}: FloatingPanelProps) {
  const [dragging, setDragging] = useState(false)

  function onDragStart(e: ReactMouseEvent) {
    e.preventDefault()
    setDragging(true)
    const startX = e.clientX - position.x
    const startY = e.clientY - position.y

    function onMove(ev: MouseEvent) {
      onPositionChange({ x: ev.clientX - startX, y: ev.clientY - startY })
    }
    function onUp() {
      setDragging(false)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function onResizeStart(e: ReactMouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setDragging(true)
    const startW = size.width
    const startH = size.height
    const startX = e.clientX
    const startY = e.clientY

    function onMove(ev: MouseEvent) {
      onSizeChange({
        width: Math.max(minWidth, startW + (ev.clientX - startX)),
        height: Math.max(minHeight, startH + (ev.clientY - startY)),
      })
    }
    function onUp() {
      setDragging(false)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return createPortal(
    <div
      className={cn(
        'fixed z-50 flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl',
      )}
      style={{ left: position.x, top: position.y, width: size.width, height: size.height }}
    >
      <div
        className="flex shrink-0 cursor-move items-center justify-between border-b border-border/60 px-3 py-2"
        onMouseDown={onDragStart}
      >
        <span className="min-w-0 truncate text-xs font-medium">{title}</span>
        {/* mousedown must not bubble to the drag handler above, or the
            drag-guard overlay it triggers swallows this button's click */}
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={onClose}
          className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
      {dragging && <div className="absolute inset-0 z-10" />}
      <div className="min-h-0 flex-1">{children}</div>
      <div
        className="absolute right-0 bottom-0 size-3 cursor-nwse-resize"
        onMouseDown={onResizeStart}
        style={{
          background:
            'linear-gradient(135deg, transparent 50%, var(--border) 50%, var(--border) 60%, transparent 60%, transparent 70%, var(--border) 70%, var(--border) 80%, transparent 80%)',
        }}
      />
    </div>,
    document.body,
  )
}
