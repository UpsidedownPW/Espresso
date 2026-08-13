import { useEffect, useRef } from 'react'
import {
  Plus,
  ClipboardPaste,
  Group as GroupIcon,
  Ungroup as UngroupIcon,
  MessageCircle,
  StickyNote,
  Copy,
  Trash2,
  Ban,
  Pencil,
  SearchCode,
  ChevronsDownUp,
  Palette,
} from 'lucide-react'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { NODE_COLOR_NAMES, getNodeColor } from '@/lib/node-colors'
import { cn } from '@/lib/utils'

export interface ContextMenuState {
  screenX: number
  screenY: number
  flowX: number
  flowY: number
  kind: 'pane' | 'node'
  nodeId?: string
  nodeType?: string
}

interface MenuItemProps {
  icon: React.ReactNode
  label: string
  onClick: () => void
  destructive?: boolean
}

function MenuItem({ icon, label, onClick, destructive }: MenuItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent',
        destructive && 'text-destructive hover:text-destructive',
      )}
    >
      {icon}
      {label}
    </button>
  )
}

export function CanvasContextMenu({
  menu,
  onClose,
}: {
  menu: ContextMenuState
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const addAnnotationNode = useWorkflowStore((s) => s.addAnnotationNode)
  const ungroupNode = useWorkflowStore((s) => s.ungroupNode)
  const pasteClipboard = useWorkflowStore((s) => s.pasteClipboard)
  const clipboard = useWorkflowStore((s) => s.clipboard)
  const duplicateNodes = useWorkflowStore((s) => s.duplicateNodes)
  const deleteNodesByIds = useWorkflowStore((s) => s.deleteNodesByIds)
  const toggleNodeDisabled = useWorkflowStore((s) => s.toggleNodeDisabled)
  const toggleNodeCollapsed = useWorkflowStore((s) => s.toggleNodeCollapsed)
  const setNodeColor = useWorkflowStore((s) => s.setNodeColor)
  const copySelection = useWorkflowStore((s) => s.copySelection)
  const selectOnly = useWorkflowStore((s) => s.selectOnly)
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const setPendingAddPosition = useUIStore((s) => s.setPendingAddPosition)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    const escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', handler)
    window.addEventListener('keydown', escHandler)
    return () => {
      window.removeEventListener('mousedown', handler)
      window.removeEventListener('keydown', escHandler)
    }
  }, [onClose])

  const flowPos = { x: menu.flowX, y: menu.flowY }

  const style: React.CSSProperties = {
    left: Math.min(menu.screenX, window.innerWidth - 200),
    top: Math.min(menu.screenY, window.innerHeight - 320),
  }

  return (
    <div
      ref={ref}
      style={style}
      className="fixed z-50 w-48 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg"
    >
      {menu.kind === 'pane' && (
        <>
          <MenuItem
            icon={<Plus className="size-3.5" />}
            label="Add Node"
            onClick={() => {
              setPendingAddPosition(flowPos)
              setCommandPaletteOpen(true)
              onClose()
            }}
          />
          {clipboard && (
            <MenuItem
              icon={<ClipboardPaste className="size-3.5" />}
              label="Paste"
              onClick={() => {
                pasteClipboard(flowPos)
                onClose()
              }}
            />
          )}
          <MenuItem
            icon={<GroupIcon className="size-3.5" />}
            label="Group"
            onClick={() => {
              addAnnotationNode('group', flowPos)
              onClose()
            }}
          />
          <MenuItem
            icon={<MessageCircle className="size-3.5" />}
            label="Comment"
            onClick={() => {
              addAnnotationNode('comment', flowPos)
              onClose()
            }}
          />
          <MenuItem
            icon={<StickyNote className="size-3.5" />}
            label="Sticky Note"
            onClick={() => {
              addAnnotationNode('stickyNote', flowPos)
              onClose()
            }}
          />
        </>
      )}
      {menu.kind === 'node' && menu.nodeId && (
        <>
          <MenuItem
            icon={<Copy className="size-3.5" />}
            label="Duplicate"
            onClick={() => {
              duplicateNodes([menu.nodeId!])
              onClose()
            }}
          />
          <MenuItem
            icon={<Copy className="size-3.5" />}
            label="Copy"
            onClick={() => {
              selectOnly([menu.nodeId!])
              copySelection()
              onClose()
            }}
          />
          <MenuItem
            icon={<SearchCode className="size-3.5" />}
            label="Inspect"
            onClick={() => {
              selectOnly([menu.nodeId!])
              onClose()
            }}
          />
          <MenuItem
            icon={<Pencil className="size-3.5" />}
            label="Rename"
            onClick={() => {
              selectOnly([menu.nodeId!])
              onClose()
            }}
          />
          {menu.nodeType === 'group' && (
            <MenuItem
              icon={<UngroupIcon className="size-3.5" />}
              label="Ungroup"
              onClick={() => {
                ungroupNode(menu.nodeId!)
                onClose()
              }}
            />
          )}
          <MenuItem
            icon={<ChevronsDownUp className="size-3.5" />}
            label="Collapse"
            onClick={() => {
              toggleNodeCollapsed(menu.nodeId!)
              onClose()
            }}
          />
          <MenuItem
            icon={<Ban className="size-3.5" />}
            label="Disable"
            onClick={() => {
              toggleNodeDisabled(menu.nodeId!)
              onClose()
            }}
          />
          <div className="my-1 h-px bg-border" />
          <div className="px-2 py-1 text-[10px] text-muted-foreground">
            Color
          </div>
          <div className="flex flex-wrap gap-1 px-2 pb-1.5">
            {NODE_COLOR_NAMES.map((name) => (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => {
                  setNodeColor(menu.nodeId!, name)
                  onClose()
                }}
                className="size-4 rounded-full ring-offset-1 hover:ring-2 hover:ring-ring"
                style={{ background: getNodeColor(name) }}
              />
            ))}
          </div>
          <div className="my-1 h-px bg-border" />
          <MenuItem
            icon={<Trash2 className="size-3.5" />}
            label="Delete"
            destructive
            onClick={() => {
              deleteNodesByIds([menu.nodeId!])
              onClose()
            }}
          />
        </>
      )}
      {menu.kind === 'pane' && (
        <>
          <div className="my-1 h-px bg-border" />
          <div className="flex items-center gap-1 px-2 py-1 text-[10px] text-muted-foreground">
            <Palette className="size-3" /> Right-click a node for more options
          </div>
        </>
      )}
    </div>
  )
}
