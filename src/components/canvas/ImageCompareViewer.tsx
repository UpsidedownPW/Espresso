import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { ResolvedImage } from '@/lib/resolve-wired-input'

interface ImageCompareViewerProps {
  imageA: ResolvedImage
  imageB: ResolvedImage
  mode: string
}

export function ImageCompareViewer({ imageA, imageB, mode }: ImageCompareViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [percent, setPercent] = useState(50)
  const draggingRef = useRef(false)

  function updateFromClientX(clientX: number) {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const pct = ((clientX - rect.left) / rect.width) * 100
    setPercent(Math.min(100, Math.max(0, pct)))
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromClientX(e.clientX)
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return
    updateFromClientX(e.clientX)
  }

  function onPointerUp() {
    draggingRef.current = false
  }

  if (mode === 'side-by-side') {
    return (
      <div className="flex size-full divide-x divide-border/60 bg-black/20">
        {[imageA, imageB].map((img) => (
          <div key={img.name} className="flex flex-1 flex-col">
            <div className="flex flex-1 items-center justify-center overflow-hidden p-2">
              <img src={img.dataUrl} alt={img.name} className="max-h-full max-w-full object-contain" />
            </div>
            <p className="truncate border-t border-border/60 bg-muted/40 px-2 py-1 text-center text-[10px] text-muted-foreground">
              {img.name}
            </p>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex size-full flex-col bg-black/20">
      <div
        ref={containerRef}
        className="nodrag nowheel relative flex-1 touch-none select-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="absolute inset-0 flex items-center justify-center p-2">
          <img
            src={imageA.dataUrl}
            alt={imageA.name}
            className="max-h-full max-w-full object-contain"
            draggable={false}
          />
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden p-2"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          <img
            src={imageB.dataUrl}
            alt={imageB.name}
            className="max-h-full max-w-full object-contain"
            draggable={false}
          />
        </div>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white"
          style={{ left: `${percent}%`, boxShadow: '0 0 0 1px rgba(0,0,0,0.4)' }}
        >
          <div className="absolute top-1/2 left-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-background/90 shadow">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M8 6 3 12l5 6M16 6l5 6-5 6" />
            </svg>
          </div>
        </div>
      </div>
      <div className="flex justify-between border-t border-border/60 bg-muted/40 px-2 py-1 text-[10px] text-muted-foreground">
        <span className="truncate">{imageA.name}</span>
        <span className="truncate">{imageB.name}</span>
      </div>
    </div>
  )
}
