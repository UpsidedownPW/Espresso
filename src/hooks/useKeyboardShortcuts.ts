import { useEffect } from 'react'
import { useReactFlow } from '@xyflow/react'
import { toast } from 'sonner'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { saveWorkflowToStorage } from '@/lib/workflow-storage'

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    target.isContentEditable ||
    target.closest('[role="dialog"]') !== null
  )
}

export function useKeyboardShortcuts() {
  const { fitView } = useReactFlow()

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey
      const typing = isTypingTarget(e.target)

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        useUIStore.getState().setCommandPaletteOpen(true)
        return
      }

      if (typing) return

      if ((e.key === 'Delete' || e.key === 'Backspace') && !mod) {
        e.preventDefault()
        useWorkflowStore.getState().deleteSelection()
        return
      }

      if (mod && e.key.toLowerCase() === 'c') {
        useWorkflowStore.getState().copySelection()
        return
      }

      if (mod && e.key.toLowerCase() === 'v') {
        useWorkflowStore.getState().pasteClipboard()
        return
      }

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) useWorkflowStore.getState().redo()
        else useWorkflowStore.getState().undo()
        return
      }

      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        useWorkflowStore.getState().redo()
        return
      }

      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        const selected = useWorkflowStore
          .getState()
          .nodes.filter((n) => n.selected)
          .map((n) => n.id)
        useWorkflowStore.getState().duplicateNodes(selected)
        return
      }

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        const { nodes, edges, viewport, workflowName } =
          useWorkflowStore.getState()
        saveWorkflowToStorage(workflowName, nodes, edges, viewport)
        toast.success(`Saved "${workflowName}"`)
        return
      }

      if (e.key.toLowerCase() === 'f' && !mod) {
        const selectedNodes = useWorkflowStore
          .getState()
          .nodes.filter((n) => n.selected)
        if (selectedNodes.length > 0) {
          fitView({ nodes: selectedNodes, duration: 300, padding: 0.3 })
        }
        return
      }

      if (e.shiftKey && e.key === '1') {
        fitView({ duration: 300, padding: 0.15 })
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [fitView])
}
