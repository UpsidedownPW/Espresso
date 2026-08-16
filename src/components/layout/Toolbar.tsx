import { useRef, useState } from 'react'
import { useReactFlow } from '@xyflow/react'
import { toast } from 'sonner'
import {
  FilePlus2,
  FolderOpen,
  Save,
  Download,
  Upload,
  Undo2,
  Redo2,
  Crosshair,
  Maximize,
  Search,
  Moon,
  Sun,
  Play,
  Pause,
  Square,
  ListOrdered,
  History,
  PanelLeft,
  PanelRight,
} from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { ToolbarButton } from './ToolbarButton'
import { OpenWorkflowDialog } from './OpenWorkflowDialog'
import { ApiKeysPopover } from './ApiKeysPopover'
import { EspressoMark } from './EspressoMark'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { saveWorkflowToStorage } from '@/lib/workflow-storage'
import { runMockSimulation, stopMockSimulation } from '@/lib/mock-runtime'

interface ToolbarProps {
  onToggleLibrary: () => void
  onToggleInspector: () => void
  libraryCollapsed: boolean
  inspectorCollapsed: boolean
}

export function Toolbar({
  onToggleLibrary,
  onToggleInspector,
  libraryCollapsed,
  inspectorCollapsed,
}: ToolbarProps) {
  const workflowName = useWorkflowStore((s) => s.workflowName)
  const setWorkflowName = useWorkflowStore((s) => s.setWorkflowName)
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const viewport = useWorkflowStore((s) => s.viewport)
  const past = useWorkflowStore((s) => s.past)
  const future = useWorkflowStore((s) => s.future)
  const undo = useWorkflowStore((s) => s.undo)
  const redo = useWorkflowStore((s) => s.redo)
  const newWorkflow = useWorkflowStore((s) => s.newWorkflow)
  const importWorkflow = useWorkflowStore((s) => s.importWorkflow)
  const simulationActive = useWorkflowStore((s) => s.simulationActive)

  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const setPendingAddPosition = useUIStore((s) => s.setPendingAddPosition)

  const { fitView } = useReactFlow()
  const [openDialogOpen, setOpenDialogOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleNew = () => {
    if (nodes.length > 0 && !confirm('Start a new workflow? Unsaved changes will be lost unless already saved.')) {
      return
    }
    newWorkflow()
    toast.success('New workflow created')
  }

  const handleSave = () => {
    saveWorkflowToStorage(workflowName, nodes, edges, viewport)
    toast.success(`Saved "${workflowName}"`)
  }

  const handleExport = () => {
    const blob = new Blob(
      [JSON.stringify({ nodes, edges, viewport }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workflowName || 'workflow'}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exported workflow JSON')
  }

  const handleImportClick = () => fileInputRef.current?.click()

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        throw new Error('Invalid workflow file')
      }
      importWorkflow(parsed)
      toast.success(`Imported "${file.name}"`)
    } catch {
      toast.error('Failed to import workflow JSON')
    }
  }

  const handleCenter = () => {
    fitView({ duration: 300, padding: 0.2, minZoom: viewport.zoom, maxZoom: viewport.zoom })
  }

  const handleZoomFit = () => {
    fitView({ duration: 300, padding: 0.15 })
  }

  const handleSearch = () => {
    setPendingAddPosition(null)
    setCommandPaletteOpen(true)
  }

  const handleRun = () => {
    if (nodes.filter((n) => n.type === 'dataNode').length === 0) {
      toast.info('Add some nodes to the canvas before running.')
      return
    }
    runMockSimulation()
    toast.message('Simulating workflow run…', {
      description: 'This is a mock run — no real execution happens in Phase 1.',
    })
  }

  return (
    <div className="flex h-12 shrink-0 items-center gap-1 border-b border-border bg-card px-2">
      <ToolbarButton
        icon={PanelLeft}
        label={libraryCollapsed ? 'Show Node Library' : 'Hide Node Library'}
        onClick={onToggleLibrary}
        active={!libraryCollapsed}
      />
      <Separator orientation="vertical" className="mx-1 h-6" />
      <div className="mr-2 flex items-center gap-1.5 pr-2">
        <EspressoMark className="size-5" />
        <Input
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          className="h-7 w-40 border-transparent bg-transparent text-sm font-medium shadow-none hover:border-border focus-visible:border-border"
        />
      </div>
      <Separator orientation="vertical" className="h-6" />

      <ToolbarButton icon={FilePlus2} label="New Workflow" onClick={handleNew} />
      <ToolbarButton
        icon={FolderOpen}
        label="Open Workflow"
        onClick={() => setOpenDialogOpen(true)}
      />
      <ToolbarButton icon={Save} label="Save Workflow" onClick={handleSave} />
      <ToolbarButton icon={Download} label="Export JSON" onClick={handleExport} />
      <ToolbarButton icon={Upload} label="Import JSON" onClick={handleImportClick} />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      <Separator orientation="vertical" className="mx-1 h-6" />

      <ToolbarButton icon={Undo2} label="Undo" onClick={undo} disabled={past.length === 0} />
      <ToolbarButton icon={Redo2} label="Redo" onClick={redo} disabled={future.length === 0} />

      <Separator orientation="vertical" className="mx-1 h-6" />

      <ToolbarButton icon={Crosshair} label="Center Graph" onClick={handleCenter} />
      <ToolbarButton icon={Maximize} label="Zoom to Fit" onClick={handleZoomFit} />
      <ToolbarButton icon={Search} label="Search Nodes (Ctrl+K)" onClick={handleSearch} />

      <Separator orientation="vertical" className="mx-1 h-6" />

      <ToolbarButton
        icon={theme === 'dark' ? Sun : Moon}
        label="Toggle Theme"
        onClick={toggleTheme}
      />
      <ApiKeysPopover />

      <div className="flex-1" />

      <span className="mr-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        Simulation
      </span>
      <ToolbarButton
        icon={Play}
        label="Run (mock simulation)"
        onClick={handleRun}
        active={simulationActive}
      />
      <ToolbarButton
        icon={Square}
        label="Stop"
        onClick={stopMockSimulation}
        disabled={!simulationActive}
      />
      <ToolbarButton icon={Pause} label="Pause (coming soon)" disabled />
      <ToolbarButton icon={ListOrdered} label="Queue (coming soon)" disabled />
      <ToolbarButton icon={History} label="History (coming soon)" disabled />

      <Separator orientation="vertical" className="mx-1 h-6" />
      <ToolbarButton
        icon={PanelRight}
        label={inspectorCollapsed ? 'Show Inspector' : 'Hide Inspector'}
        onClick={onToggleInspector}
        active={!inspectorCollapsed}
      />

      <OpenWorkflowDialog open={openDialogOpen} onOpenChange={setOpenDialogOpen} />
    </div>
  )
}
