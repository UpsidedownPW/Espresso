# Espresso

A production-quality frontend prototype for a node-based AI workflow builder — think Grasshopper, ComfyUI, Blender Geometry Nodes, or Unreal Blueprints, built with modern web tech.

This is a **Phase 1 UI-only prototype**: there is no backend, no execution engine, no API calls, and no auth. Every node type is defined by data (JSON), and "running" a workflow is a simulated mock (queued → running → success/failed with fake timing/token stats) so the interaction model can be built and refined before any real execution engine exists. See [`Spec.md`](./Spec.md) for the full product spec and [`CLAUDE.md`](./CLAUDE.md) for an architecture overview.

## Features

- Infinite canvas (pan/zoom/box-select) built on [React Flow](https://reactflow.dev/)
- Fully data-driven node system — 30 sample node types across 14 categories, each defined as a JSON file in `src/data/nodes/`; adding a new node type means adding a JSON file, not writing a component
- Typed ports with per-type color/icon/tooltip (text, image, video, audio, json, number, boolean, mask, model, prompt, embedding, directory, file)
- Resizable/collapsible panel layout (Node Library / Canvas / Inspector) that remembers itself across sessions
- Undo/redo, copy/paste/duplicate, comments/sticky notes/groups, right-click context menus, `Ctrl+K` search palette
- Mock run simulation with animated status indicators and fake elapsed-time/token/image stats
- Save/Open/Export/Import workflows, all persisted to `localStorage`
- Dark-mode-first, professional visual theme (Tailwind CSS v4 + shadcn/ui)

## Getting started

```
npm install
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm run lint      # oxlint
```

## Tech stack

React 19, TypeScript, Vite, React Flow (`@xyflow/react`), Zustand, Tailwind CSS v4, shadcn/ui, React Hook Form, Framer Motion, Lucide Icons.
