import { useEffect } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppShell } from '@/components/layout/AppShell'
import { useUIStore } from '@/store/useUIStore'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { writeAutosave } from '@/lib/workflow-storage'

function useThemeSync() {
  const theme = useUIStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])
  return theme
}

function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = useWorkflowStore.subscribe((state) => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        writeAutosave(
          state.nodes,
          state.edges,
          state.viewport,
          state.workflowName,
        )
      }, 400)
    })
    return () => {
      if (timer) clearTimeout(timer)
      unsubscribe()
    }
  }, [])
}

function App() {
  const theme = useThemeSync()
  useAutosave()

  return (
    <ReactFlowProvider>
      <TooltipProvider delayDuration={200}>
        <AppShell />
        <Toaster
          theme={theme === 'dark' ? 'dark' : 'light'}
          position="bottom-right"
        />
      </TooltipProvider>
    </ReactFlowProvider>
  )
}

export default App
