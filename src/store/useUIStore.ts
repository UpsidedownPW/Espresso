import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'dark' | 'light'

interface UIState {
  theme: ThemeMode
  nodeLibraryCollapsed: boolean
  inspectorCollapsed: boolean
  nodeLibrarySize: number
  inspectorSize: number
  snapToGrid: boolean
  showGrid: boolean
  showMinimap: boolean
  commandPaletteOpen: boolean
  pendingAddPosition: { x: number; y: number } | null
  toggleTheme: () => void
  setNodeLibraryCollapsed: (v: boolean) => void
  setInspectorCollapsed: (v: boolean) => void
  setNodeLibrarySize: (v: number) => void
  setInspectorSize: (v: number) => void
  setSnapToGrid: (v: boolean) => void
  setShowGrid: (v: boolean) => void
  setShowMinimap: (v: boolean) => void
  setCommandPaletteOpen: (v: boolean) => void
  setPendingAddPosition: (v: { x: number; y: number } | null) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: 'dark',
      nodeLibraryCollapsed: false,
      inspectorCollapsed: false,
      nodeLibrarySize: 18,
      inspectorSize: 22,
      snapToGrid: false,
      showGrid: true,
      showMinimap: true,
      commandPaletteOpen: false,
      pendingAddPosition: null,
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setNodeLibraryCollapsed: (v) => set({ nodeLibraryCollapsed: v }),
      setInspectorCollapsed: (v) => set({ inspectorCollapsed: v }),
      setNodeLibrarySize: (v) => set({ nodeLibrarySize: v }),
      setInspectorSize: (v) => set({ inspectorSize: v }),
      setSnapToGrid: (v) => set({ snapToGrid: v }),
      setShowGrid: (v) => set({ showGrid: v }),
      setShowMinimap: (v) => set({ showMinimap: v }),
      setCommandPaletteOpen: (v) => set({ commandPaletteOpen: v }),
      setPendingAddPosition: (v) => set({ pendingAddPosition: v }),
    }),
    {
      name: 'espresso-ui',
      partialize: (s) => ({
        theme: s.theme,
        nodeLibraryCollapsed: s.nodeLibraryCollapsed,
        inspectorCollapsed: s.inspectorCollapsed,
        nodeLibrarySize: s.nodeLibrarySize,
        inspectorSize: s.inspectorSize,
        snapToGrid: s.snapToGrid,
        showGrid: s.showGrid,
        showMinimap: s.showMinimap,
      }),
    },
  ),
)
