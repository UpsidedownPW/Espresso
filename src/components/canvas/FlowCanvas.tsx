import { useCallback, useState } from 'react'
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  MiniMap,
  Controls,
  useReactFlow,
  type Node as RFNode,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useWorkflowStore } from '@/store/useWorkflowStore'
import { useUIStore } from '@/store/useUIStore'
import { nodeTypes } from './nodeTypes'
import { CanvasContextMenu, type ContextMenuState } from './CanvasContextMenu'
import { getNodeDefinition } from '@/data/node-registry'

export function FlowCanvas() {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange)
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange)
  const onConnect = useWorkflowStore((s) => s.onConnect)
  const setViewport = useWorkflowStore((s) => s.setViewport)
  const addNodeFromDefinition = useWorkflowStore(
    (s) => s.addNodeFromDefinition,
  )
  const selectOnly = useWorkflowStore((s) => s.selectOnly)

  const snapToGrid = useUIStore((s) => s.snapToGrid)
  const showGrid = useUIStore((s) => s.showGrid)
  const showMinimap = useUIStore((s) => s.showMinimap)
  const setCommandPaletteOpen = useUIStore((s) => s.setCommandPaletteOpen)
  const setPendingAddPosition = useUIStore((s) => s.setPendingAddPosition)

  const { screenToFlowPosition } = useReactFlow()
  const [menu, setMenu] = useState<ContextMenuState | null>(null)

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      const defId = event.dataTransfer.getData(
        'application/espresso-node-def',
      )
      if (!defId) return
      const def = getNodeDefinition(defId)
      if (!def) return
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      addNodeFromDefinition(def, position)
    },
    [screenToFlowPosition, addNodeFromDefinition],
  )

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onPaneContextMenu = useCallback(
    (event: MouseEvent | React.MouseEvent) => {
      event.preventDefault()
      const me = event as React.MouseEvent
      const flowPos = screenToFlowPosition({ x: me.clientX, y: me.clientY })
      setMenu({
        screenX: me.clientX,
        screenY: me.clientY,
        flowX: flowPos.x,
        flowY: flowPos.y,
        kind: 'pane',
      })
    },
    [screenToFlowPosition],
  )

  const onNodeContextMenu = useCallback(
    (event: React.MouseEvent, node: RFNode) => {
      event.preventDefault()
      if (!node.selected) selectOnly([node.id])
      const flowPos = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      setMenu({
        screenX: event.clientX,
        screenY: event.clientY,
        flowX: flowPos.x,
        flowY: flowPos.y,
        kind: 'node',
        nodeId: node.id,
        nodeType: node.type,
      })
    },
    [screenToFlowPosition, selectOnly],
  )

  const onPaneDoubleClickCapture = useCallback(
    (event: React.MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.classList.contains('react-flow__pane')) return
      const flowPos = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      })
      setPendingAddPosition(flowPos)
      setCommandPaletteOpen(true)
    },
    [screenToFlowPosition, setPendingAddPosition, setCommandPaletteOpen],
  )

  return (
    <div
      className="relative h-full w-full"
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDoubleClickCapture={onPaneDoubleClickCapture}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onMoveEnd={(_, vp) => setViewport(vp)}
        onPaneContextMenu={onPaneContextMenu}
        onNodeContextMenu={onNodeContextMenu}
        onPaneClick={() => setMenu(null)}
        defaultViewport={useWorkflowStore.getState().viewport}
        snapToGrid={snapToGrid}
        snapGrid={[16, 16]}
        selectionKeyCode="Shift"
        multiSelectionKeyCode={['Meta', 'Control']}
        deleteKeyCode={null}
        minZoom={0.1}
        maxZoom={2.5}
        proOptions={{ hideAttribution: true }}
        className="bg-background"
      >
        {showGrid && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.2}
            className="opacity-60"
          />
        )}
        <Controls
          className="!border !border-border !bg-card !shadow-md [&>button]:!border-border [&>button]:!bg-card [&>button]:!text-foreground [&>button:hover]:!bg-accent"
        />
        {showMinimap && (
          <MiniMap
            className="!border !border-border !bg-card"
            maskColor="rgba(0,0,0,0.45)"
            nodeColor={() => 'var(--muted-foreground)'}
          />
        )}
      </ReactFlow>
      {nodes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-xl border border-dashed border-border/70 px-6 py-4 text-center">
            <p className="text-sm font-medium text-muted-foreground">
              Your canvas is empty
            </p>
            <p className="mt-1 text-xs text-muted-foreground/70">
              Drag a node from the library, double-click here, or press{' '}
              <kbd className="rounded border border-border px-1 py-0.5 font-mono">
                Ctrl K
              </kbd>{' '}
              to add one.
            </p>
          </div>
        </div>
      )}
      {menu && <CanvasContextMenu menu={menu} onClose={() => setMenu(null)} />}
    </div>
  )
}
