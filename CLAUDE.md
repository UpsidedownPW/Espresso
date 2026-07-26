# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

A production-quality frontend for a node-based AI workflow builder (think Grasshopper, ComfyUI, Blender Geometry Nodes, Unreal Blueprints). Per `Spec.md`, Phase 1 is **UI only**: no execution engine, no API calls, no workflow processing, no auth, and no persistence beyond Local Storage. `Spec.md` is the authoritative detailed spec (layout, panels, node/port types, keyboard shortcuts, context menus, JSON schemas) — read it directly for anything not covered below.

## Commands

```
npm run dev      # start Vite dev server
npm run build     # tsc -b && vite build
npm run lint      # oxlint
npm run preview   # preview a production build
```

There is no test runner configured yet. `tsc -b` runs with `noUnusedLocals`/`noUnusedParameters` on, so unused imports/vars fail the build.

## Tech Stack

React 19, TypeScript, Vite, `@xyflow/react` (React Flow v12), Zustand, Tailwind CSS v4 (via `@tailwindcss/vite`, CSS-first config — no `tailwind.config.js`), shadcn/ui (`new-york` style, components in `src/components/ui`), React Hook Form, Framer Motion, Lucide Icons, `react-resizable-panels` v4 (note: this major version renamed its primitives to `Group`/`Panel`/`Separator` — see `src/components/ui/resizable.tsx`).

Path alias `@/*` → `src/*` (configured in both `tsconfig.app.json`/`tsconfig.json` and `vite.config.ts`; no `baseUrl`, since TS 6 deprecated it).

## Architecture

**Node definitions are the data-driving layer.** Every node type is a JSON file in `src/data/nodes/*.json` matching `NodeDefinition` (`src/types/node-definition.ts`): id, category, name, description, icon, color, inputs/outputs (typed ports), and a `properties` array describing inspector/body controls (textarea, slider, number, toggle, dropdown, file, json). `src/data/node-registry.ts` loads all of them at build time via `import.meta.glob('./nodes/*.json', { eager: true })` — **adding a node type means adding a JSON file, not touching renderer code.** `DataNode.tsx`, `PropertyControl.tsx`, and the Inspector all render purely from this metadata; there are no per-node-type components.

**State lives in two Zustand stores, not React state:**
- `useWorkflowStore` (`src/store/useWorkflowStore.ts`) — the graph itself: React Flow `nodes`/`edges` (typed via `src/types/flow.ts`), viewport, undo/redo history (`past`/`future` snapshot stacks, committed explicitly via `commit()` before structural edits — not on every drag pixel, see `onNodesChange`), clipboard, and all graph-mutating actions (add/duplicate/delete/connect/paste/import/export). It hydrates synchronously from `localStorage` autosave at module-load time (not in a `useEffect`) specifically so React Flow's `defaultViewport` — which is only read once on mount — picks up the restored pan/zoom; don't move that read into an effect.
- `useUIStore` (`src/store/useUIStore.ts`) — panel sizes/collapse state, theme, grid/minimap/snap toggles. Persisted via zustand's `persist` middleware with a `partialize` that excludes transient fields (`commandPaletteOpen`, `pendingAddPosition`).

**Four React Flow node types** are registered in `src/components/canvas/nodeTypes.ts`: `dataNode` (the data-driven AI/utility nodes), `comment`, `stickyNote`, `group` — the latter three are annotation primitives with their own small components (not JSON-defined, since they have no ports/properties).

**Mock runtime simulation** (`src/lib/mock-runtime.ts`) computes topological layers over the current graph's edges and walks nodes through `queued → running → success/failed` with `setTimeout` chains, writing fake `elapsedMs`/`tokens`/`images` onto node data and pulsing edge `animated` state. It's a standalone module operating on `useWorkflowStore.getState()` (not a store method) so the Toolbar's Run/Stop buttons can call `runMockSimulation()`/`stopMockSimulation()` directly.

**Persistence** (`src/lib/workflow-storage.ts`): a debounced autosave (single slot, `espresso.autosave`) plus named multi-slot saves (`espresso.workflows`) used by the toolbar's Save/Open actions. Both are plain `localStorage`, matching the Phase 1 "no persistence beyond Local Storage" constraint.

**Layout** (`src/components/layout/AppShell.tsx`): Toolbar (top) + resizable panel group (Node Library / Canvas / Inspector) + StatusBar (bottom). Panel collapse is driven by `PanelImperativeHandle` refs (`react-resizable-panels`' `collapse()`/`expand()`), toggled from buttons in the Toolbar rather than inside the panels themselves, since the refs live in `AppShell`.

## Core Constraints (from Spec.md)

- **Entirely data-driven renderer** — see above. No hardcoded node layouts.
- **Phase 1 scope boundary is strict** — no real execution/API calls/auth. The mock runtime is the only "execution" that exists, and it's explicitly fake (see `mock-runtime.ts`).
- **Preserve extension points, don't build them** — Next.js, Supabase, WebSockets, a real execution engine, MCP tools, a plugin SDK, and reusable subgraph "clusters" are named future-compatibility targets in `Spec.md`. Don't implement these; don't architect in ways that would block them later.
