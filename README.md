# Annotate

A small, focused tool for circling and pointing things out on a screenshot or
photo — directly in the browser. No infinite whiteboard, no resized exports:
what you draw lines up exactly, at your image's full resolution.

## Why this exists

Most annotation tools fall into one of two traps. Either they're full
whiteboard apps — infinite canvas, multiple pages, way more than you need
just to circle one thing on one screenshot. Or they let you draw freely, then
export a resized, re-rasterized copy that no longer matches your original
image.

This tool does one thing: your image stays your image. Open it, draw a
circle, add an arrow, export — and the file you get back is exactly the size
of the one you opened, annotations included, pixel for pixel.

## Features

- **Open / drag-and-drop / paste** an image (PNG, JPEG, WebP)
- **Select, ellipse, rectangle, arrow, and text** tools — nothing else, on
  purpose; hold `Shift` while drawing an ellipse or rectangle to constrain it
  to a circle / square
- **Hand-drawn "sketch" rendering** via [rough.js](https://roughjs.com), the
  same renderer Excalidraw uses, with a properties panel to tune stroke
  color/width/style, sloppiness (Architect / Artist / Cartoonist), and fill
  style/color per shape
- **Click-to-place, in-place text editing**, Excalidraw-style: click with the
  text tool (or double-click existing text) to type directly on the canvas,
  multi-line supported, with a font-size picker (16/20/28/36px) in the
  properties panel
- **Multi-selection**: `Shift`+click to add/remove a shape, drag a marquee on
  empty canvas to rubber-band select, `Ctrl/Cmd+A` to select all — style
  changes, moves, and deletes then apply to the whole selection at once
- **Grouping**: bundle the selection with `Ctrl/Cmd+G` (`Ctrl/Cmd+Shift+G` to
  ungroup); clicking any member selects the whole group and they move
  together. A **Groups panel** lists every group with an editable name, a
  member count, select-group and ungroup actions
- **Move, resize, and delete** annotations with a clean selection UI — text
  resizes from its corner handles, scaling font size uniformly rather than
  stretching
- **Undo / redo**, with drag and resize gestures (and whole text edits)
  collapsed into a single history entry
- **Fit / 100% / zoom in / zoom out**, with a scrollable workspace so large
  images stay fully reachable at any zoom level
- **Keyboard shortcuts**: `V` select, `C` ellipse, `R` rectangle, `A` arrow,
  `T` text, `Ctrl/Cmd+A` select all, `Ctrl/Cmd+G` / `Ctrl/Cmd+Shift+G`
  group / ungroup, `Delete` / `Backspace` to remove the selection,
  `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo
- **Exact-resolution export** to PNG — the exported file's dimensions always
  match the original image's `naturalWidth` × `naturalHeight`
- **100% client-side**: no backend, no upload, nothing ever leaves the
  browser

## Tech stack

- [Vue 3](https://vuejs.org) — Composition API, `<script setup lang="ts">`
- [TypeScript](https://www.typescriptlang.org) — strict mode, no `any`
- [Vite](https://vite.dev) — dev server and build
- [Tailwind CSS v4](https://tailwindcss.com) — styling
- [Vue Router](https://router.vuejs.org) — landing page (`/`) and editor
  (`/app`)
- [rough.js](https://roughjs.com) — hand-drawn sketch rendering, shared
  between the SVG preview and the canvas export
- [lucide-vue](https://lucide.dev) — icons
- [Vitest](https://vitest.dev) — unit tests

No state-management library, no drawing framework (Fabric/Konva/Excalidraw)
— the workspace is a plain `<img>` with an SVG overlay on top, and a handful
of small composables (`ref`/`reactive`/`computed`) hold the app state.

## Getting started

```bash
npm install
npm run dev
```

Other scripts:

```bash
npm run build    # type-check (vue-tsc) + production build
npm run preview  # preview the production build locally
npm run test     # run the Vitest unit tests
```

## How precision is guaranteed

The core constraint of this project is that **an annotation drawn on a
resized or zoomed preview must land in the exact same place when the image
is exported at full resolution.** This drives most of the architecture:

- Annotations are stored in the **original image's pixel coordinates**
  (`naturalWidth` × `naturalHeight`), never in CSS/screen pixels.
- `utils/coordinates.ts` is the single place that converts between screen
  space and image space, using one `scale` factor
  (`displayWidth / naturalWidth`).
- The workspace `<svg>` uses `viewBox="0 0 naturalWidth naturalHeight"`, so
  it scales uniformly with the `<img>` it sits on top of — no manual
  transform math for rendering.
- Export draws onto an offscreen `<canvas>` sized exactly to
  `naturalWidth` × `naturalHeight`, never a screenshot of the DOM.
- The hand-drawn sketch effect uses a fixed random seed per shape
  (`utils/rough.ts`), shared verbatim between the SVG preview and the
  canvas export, so rough.js's deterministic RNG reproduces the exact same
  sketch in both places.
- Text follows the same rule: font size and line height are stored in
  image-space pixels, and `utils/textLayout.ts` is the single place that
  measures and lays out text, shared verbatim between the SVG preview, the
  live editing textarea, and the canvas export.

## Project structure

```text
src/
  components/
    AppToolbar.vue          top toolbar: tools, group/ungroup, undo/redo, zoom, export
    PropertiesPanel.vue     floating style panel (stroke, fill, sloppiness)
    GroupsPanel.vue         floating panel: group list, rename, select, ungroup
    ImageDropzone.vue       empty-state drag & drop / open dialog
    ImageWorkspace.vue      sizing, pointer interaction state machine
    AnnotationOverlay.vue   renders the annotation list + selection
    annotations/
      EllipseAnnotation.vue
      RectangleAnnotation.vue
      ArrowAnnotation.vue
      TextAnnotation.vue
      SelectionHandles.vue

  composables/
    useAnnotations.ts    annotation list, multi-selection, groups, style defaults, undo/redo
    useHistory.ts        generic past/present/future undo-redo stack
    useImageLoader.ts     file loading, decoding, object URL lifecycle
    useZoom.ts            fit/100%/zoom state
    useKeyboardShortcuts.ts

  types/
    annotations.ts   discriminated union: EllipseAnnotation | RectangleAnnotation | ArrowAnnotation | TextAnnotation
    image.ts         ImageDocument (natural size, bitmap, object URL)

  utils/
    coordinates.ts   screen <-> image space conversion
    geometry.ts       rects, hit-test distances, resize handles, clamping
    hitTesting.ts     annotation hit testing
    rough.ts          shared rough.js option-building (preview + export)
    textLayout.ts     shared text measurement/layout (preview + export)
    exportImage.ts    full-resolution canvas export

  views/
    LandingView.vue   marketing/explainer page ("/")
    EditorView.vue     the editor itself ("/app")

  router/index.ts
```

## Privacy

There's no backend and no upload. Once the page is loaded, the app works
without a network connection — your image is decoded, annotated, and
exported entirely on your machine.

## Tests

```bash
npm run test
```

Covers the logic that has to be exactly right: coordinate conversion
(screen ↔ image space, including round-trips), geometry (distance to a
segment, ellipse/rect normalization and resize, point-in-ellipse/rect,
corner-handle resize scale and anchoring, rect intersection and bounding
box), rough.js option building (roughness mapping, dash patterns), the
annotation composable (multi-selection, grouping / ungrouping, group
naming, batch style/delete), and the undo/redo history stack.
