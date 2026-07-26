# Specification: Visual AI Workflow Builder (UI Prototype Only)

## Objective

Build a production-quality frontend for a node-based AI workflow builder. This phase intentionally contains **no execution engine, API calls, workflow processing, or AI functionality**. The objective is to perfect the interaction model before implementing any backend logic.

The application should feel comparable to Grasshopper, ComfyUI, Blender Geometry Nodes, Unreal Blueprints, or XFigura, while using modern web technologies and a clean, design-focused interface.

---

# Tech Stack

* React
* TypeScript
* Vite
* React Flow (XYFlow)
* Zustand
* TailwindCSS
* shadcn/ui
* React Hook Form
* Framer Motion
* Lucide Icons

Future compatibility

* Next.js
* Supabase
* WebSockets
* AI execution engine
* MCP tools
* Local plugin SDK

---

# Phase 1 Goals

Only implement UI.

Everything should be simulated.

No backend.

No API calls.

No workflow execution.

No authentication.

No persistence beyond Local Storage.

---

# Main Layout

```
---------------------------------------------------------
 Top Toolbar
---------------------------------------------------------

 Node Library     Canvas             Inspector
 (left)                              (right)

---------------------------------------------------------
 Bottom Status Bar
---------------------------------------------------------
```

Resizable panels.

Collapsible panels.

Remember layout between sessions.

---

# Canvas

Infinite canvas.

Features

* Pan
* Zoom
* Mouse wheel zoom
* Box selection
* Shift multi-select
* Ctrl/Cmd select
* Drag nodes
* Snap to grid
* Optional grid
* Minimap
* Background dots
* Undo
* Redo

---

# Toolbar

Buttons

New Workflow

Open Workflow

Save Workflow

Export JSON

Import JSON

Undo

Redo

Center Graph

Zoom to Fit

Search Nodes

Theme Toggle

Future placeholders

Run

Pause

Stop

Queue

History

---

# Left Panel

## Node Library

Search box

Categories

Prompt

Language Models

Image

Video

Audio

Vision

Utilities

Logic

Data

Files

Memory

Input

Output

Custom

---

Each node displays

Icon

Name

Description

Tags

Inputs

Outputs

---

Dragging

Drag onto canvas

Double-click to add

---

# Right Panel

Inspector

Shows currently selected object.

If node selected

Name

Description

Editable properties

Inputs

Outputs

Color

Icon

Node Notes

Advanced Settings

JSON View

If edge selected

Label

Color

Type

Animated

---

# Node Structure

Every node should come from JSON.

Example

```json
{
  "id":"gpt-image",

  "category":"Image",

  "name":"GPT Image",

  "description":"Generate images",

  "icon":"image",

  "color":"purple",

  "inputs":[
      {
         "name":"Prompt",
         "type":"text"
      },
      {
         "name":"Reference Image",
         "type":"image"
      }
  ],

  "outputs":[
      {
         "name":"Image",
         "type":"image"
      }
  ],

  "properties":[

      {
         "type":"textarea",
         "label":"Prompt"
      },

      {
         "type":"slider",
         "label":"Creativity"
      }

  ]
}
```

The renderer should be entirely data-driven.

No hardcoded node layouts.

---

# Dynamic Ports

Inputs generated from JSON.

Outputs generated from JSON.

Supported types

Text

Image

Video

Audio

JSON

Number

Boolean

Mask

Model

Prompt

Embedding

Directory

File

Unknown

Each type gets

Unique color

Unique icon

Tooltip

---

# Node Types

## Prompt Node

Large text box

Token counter

Character count

Resizable

Placeholder text

---

## Image Node

Image preview

Upload placeholder

Drag image placeholder

Image dimensions

Thumbnail

---

## Video Node

Video thumbnail

Play icon

Timeline placeholder

---

## Text Node

Multiline editor

Syntax highlighting later

---

## Number Node

Slider

Numeric field

---

## Boolean Node

Toggle

---

## Dropdown Node

Dynamic options

---

## JSON Node

Pretty printed JSON

Collapse

Expand

---

## Model Node

Dropdown

Provider

Model

Temperature

Future settings hidden

---

# Node Appearance

Rounded cards

Header

Body

Footer

Ports aligned

Hover animation

Selection glow

Execution status placeholder

---

Status indicators

Ready

Warning

Error

Disabled

Future Running

Future Success

Future Failed

---

# Connections

Bezier lines

Animated option

Delete

Reconnect

Hover highlight

Port compatibility colors

No execution validation yet

---

# Workflow JSON

Entire graph serializable.

```json
{
    "nodes":[...],

    "edges":[...],

    "viewport":{

    }
}
```

Import/export supported.

---

# Node Definition JSON

Separate file.

```
/nodes

gpt.json

claude.json

gemini.json

flux.json

video.json

etc
```

or

```
nodes.json
```

Application loads dynamically.

---

# Placeholder Content

Every node should contain fake UI.

Examples

GPT Image

Prompt textbox

Reference image preview

Aspect Ratio dropdown

Seed textbox

Generate button (disabled)

---

Claude

Prompt textbox

Temperature slider

Max Tokens

System Prompt

---

Vision

Image preview

Prompt

Confidence slider

---

Video

Prompt

Duration dropdown

FPS

Preview thumbnail

---

# Search

Search nodes

Search descriptions

Search tags

Keyboard shortcut

CMD-K

---

# Context Menu

Right click canvas

Add Node

Paste

Group

Comment

Sticky Note

---

Right click node

Duplicate

Delete

Disable

Rename

Copy

Inspect

Color

Collapse

---

# Comments

Resizable

Markdown

Color

No execution

---

# Groups

Colored group boxes

Title

Collapse later

---

# Keyboard Shortcuts

Delete

Copy

Paste

Undo

Redo

Duplicate

Frame Selected

Zoom Fit

Search

Save

---

# Visual Theme

Dark mode first.

Neutral gray background.

Subtle colored node headers.

Modern architectural software aesthetic.

Minimal gradients.

Thin borders.

No glassmorphism.

Professional.

---

# Sample Starter Nodes

Input Prompt

System Prompt

Claude

GPT

Gemini

GPT Image

Flux

Stable Diffusion

Reference Image

Mask

Upscaler

Vision

Image Compare

JSON Viewer

Condition

Loop

Merge

Split

Delay

Video Generator

Image Sequence

Frame Extract

Text Output

Image Output

Video Output

Comment

Sticky Note

---

# Mock Runtime

Although nothing executes, simulate interaction:

* Clicking a disabled **Run** button briefly changes connected nodes to a "queued" state, then "running," then "completed" with animated status indicators.
* Allow users to manually set a node's status (Ready, Running, Success, Warning, Error) from the inspector to preview execution states.
* Animate connection paths and status badges during the simulation.
* Display fake elapsed times and token/image counts for realism.

This lets the UI be exercised without implementing a backend.

---

# Extensibility Requirements

The UI architecture should assume that every capability will eventually be plugin-based.

Node definitions should be loaded dynamically from JSON, with the renderer creating ports, controls, icons, colors, and inspectors entirely from the metadata. Adding a new node should require only adding a JSON definition, not modifying application code.

Reserve extension points for future:

* Custom node packages
* Provider-specific configuration panels
* AI execution services
* Workflow validation
* Versioning and migration
* Collaborative editing
* Live execution streaming
* Asset management
* User-defined node templates
* Reusable subgraphs ("clusters") analogous to Grasshopper clusters, where an entire workflow can be encapsulated and reused as a single node.

The primary architectural goal is that the frontend remains almost entirely data-driven, allowing the eventual backend execution engine to be integrated with minimal changes to the UI layer.
