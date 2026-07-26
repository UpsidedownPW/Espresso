import { useRef } from 'react'
import type { PanelImperativeHandle } from 'react-resizable-panels'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable'
import { Toolbar } from './Toolbar'
import { NodeLibraryPanel } from './NodeLibraryPanel'
import { InspectorPanel } from './InspectorPanel'
import { StatusBar } from './StatusBar'
import { FlowCanvas } from '@/components/canvas/FlowCanvas'
import { CommandSearch } from '@/components/search/CommandSearch'
import { useUIStore } from '@/store/useUIStore'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'

export function AppShell() {
  useKeyboardShortcuts()

  const nodeLibraryCollapsed = useUIStore((s) => s.nodeLibraryCollapsed)
  const inspectorCollapsed = useUIStore((s) => s.inspectorCollapsed)
  const setNodeLibraryCollapsed = useUIStore((s) => s.setNodeLibraryCollapsed)
  const setInspectorCollapsed = useUIStore((s) => s.setInspectorCollapsed)
  const nodeLibrarySize = useUIStore((s) => s.nodeLibrarySize)
  const inspectorSize = useUIStore((s) => s.inspectorSize)
  const setNodeLibrarySize = useUIStore((s) => s.setNodeLibrarySize)
  const setInspectorSize = useUIStore((s) => s.setInspectorSize)

  const libraryPanelRef = useRef<PanelImperativeHandle>(null)
  const inspectorPanelRef = useRef<PanelImperativeHandle>(null)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <Toolbar
        libraryCollapsed={nodeLibraryCollapsed}
        inspectorCollapsed={inspectorCollapsed}
        onToggleLibrary={() => {
          const panel = libraryPanelRef.current
          if (!panel) return
          if (panel.isCollapsed()) panel.expand()
          else panel.collapse()
        }}
        onToggleInspector={() => {
          const panel = inspectorPanelRef.current
          if (!panel) return
          if (panel.isCollapsed()) panel.expand()
          else panel.collapse()
        }}
      />
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup orientation="horizontal" className="h-full">
          <ResizablePanel
            panelRef={libraryPanelRef}
            defaultSize={String(nodeLibraryCollapsed ? 0 : nodeLibrarySize)}
            minSize="14"
            maxSize="32"
            collapsible
            collapsedSize={0}
            onResize={(size, _id, prevSize) => {
              // prevSize is undefined for the mount-time layout pass(es) — only
              // persist sizes/collapse state from real user-driven resizes.
              if (prevSize === undefined) return
              const collapsed = size.asPercentage < 1
              setNodeLibraryCollapsed(collapsed)
              if (!collapsed) setNodeLibrarySize(size.asPercentage)
            }}
          >
            <NodeLibraryPanel />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel
            defaultSize={String(100 - nodeLibrarySize - inspectorSize)}
            minSize="30"
          >
            <FlowCanvas />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel
            panelRef={inspectorPanelRef}
            defaultSize={String(inspectorCollapsed ? 0 : inspectorSize)}
            minSize="16"
            maxSize="36"
            collapsible
            collapsedSize={0}
            onResize={(size, _id, prevSize) => {
              if (prevSize === undefined) return
              const collapsed = size.asPercentage < 1
              setInspectorCollapsed(collapsed)
              if (!collapsed) setInspectorSize(size.asPercentage)
            }}
          >
            <InspectorPanel />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <StatusBar />
      <CommandSearch />
    </div>
  )
}
