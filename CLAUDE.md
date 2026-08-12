# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Annotate: a small, focused, 100% client-side tool for circling and pointing things out on a screenshot or photo, in the browser. No backend, no upload. The core constraint driving the whole architecture: **an annotation drawn on a resized/zoomed preview must land in the exact same place when exported at the image's full original resolution.**

## Commands

```bash
npm run dev       # start Vite dev server
npm run build      # type-check (vue-tsc -b) + production build — always run before considering a change done
npm run preview    # preview the production build
npm run test        # run all Vitest unit tests (environment: node)
```

Run a single test file: `npx vitest run src/utils/coordinates.test.ts`
Run tests matching a name: `npx vitest run -t "some test name"`

There is no separate lint script; `npm run build`'s `vue-tsc -b` step is the type-checking gate (strict mode, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` all on — see `tsconfig.app.json`).

## Architecture

### Coordinate space is the whole ballgame

Annotations are stored **only** in the original image's pixel space (`naturalWidth` x `naturalHeight`), never in CSS/screen pixels.

- `utils/coordinates.ts` is the single place that converts screen ↔ image space, via one `scale` factor (`displayWidth / naturalWidth`).
- The workspace `<svg>` overlay uses `viewBox="0 0 naturalWidth naturalHeight"`, so it scales uniformly with the `<img>` beneath it — no manual transform math needed for rendering at any zoom level.
- Export (`utils/exportImage.ts`) draws onto an offscreen `<canvas>` sized exactly to `naturalWidth` x `naturalHeight` — never a screenshot/rasterization of the DOM.
- Numeric fields on annotations (e.g. `strokeWidth`) are in image-space pixels, not CSS pixels; the overlay compensates for current zoom so on-screen appearance stays sane at any zoom.

If you touch anything geometry-related, keep this invariant intact: draw-preview-space and export-space must always agree.

### Deterministic hand-drawn rendering (rough.js)

The "sketch" look comes from [rough.js](https://roughjs.com) (same renderer Excalidraw uses). Its RNG is seeded *solely* from `options.seed` (see `node_modules/roughjs/bin/math.js`) — no external entropy. Each annotation gets one fixed `seed` at creation time (`useAnnotations.ts` → `generateSeed()`, must stay >= 1 since 0 is falsy and falls back to `Math.random()`).

`utils/rough.ts` (`buildStrokeOptions` / `buildEllipseOptions`) is the **single shared place** that turns an annotation's style fields into rough.js `Options`. Both the SVG preview (`components/annotations/*.vue`) and the canvas export (`utils/exportImage.ts`) must build options through these same functions with the same seed — that's what keeps the on-screen preview and the exported PNG pixel-identical, not just aligned. Never build `Options` ad hoc in a component.

### State: composables, no store library

No Vuex/Pinia, no drawing framework (Fabric/Konva/Excalidraw). App state lives in a handful of composables built from `ref`/`computed`:

- `useAnnotations.ts` — the annotation list, selection, active tool, style defaults (stroke/fill/sloppiness), and undo/redo, built on top of `useHistory`. Drag/resize gestures use `beginTransaction()` → `insertDraft()`/`updateDraft()` (live preview, no history entries) → `commitTransaction()` (one history entry per whole gesture) / `cancelTransaction()`. Don't call `history.push` directly for interactive edits — go through this transaction API or every `pointermove` becomes its own undo step.
- `useHistory.ts` — generic, low-level past/present/future undo-redo stack. Intentionally exposes raw refs so callers implement their own transaction policy on top (see above); don't add annotation-specific logic here.
- `useImageLoader.ts` — file loading/decoding and object URL lifecycle.
- `useZoom.ts` — fit / 100% / zoom in/out state.
- `useKeyboardShortcuts.ts` — `V` select, `C` ellipse, `A` arrow, `Delete`/`Backspace`, `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo.

### Annotation model

`types/annotations.ts` defines a discriminated union on `type`: `EllipseAnnotation | ArrowAnnotation`, both extending `BaseAnnotation` (id, stroke fields, `sloppiness`, `seed`). When adding a new field or annotation type, update the union, the `create*` functions in `useAnnotations.ts`, `utils/rough.ts` option builders, the SVG component under `components/annotations/`, and the corresponding draw function in `utils/exportImage.ts` together — these four are meant to stay in lockstep.

### Directory map

```
src/
  components/            AppToolbar, PropertiesPanel, ImageDropzone, ImageWorkspace, AnnotationOverlay
    annotations/         EllipseAnnotation.vue, ArrowAnnotation.vue, SelectionHandles.vue (SVG preview)
  composables/           useAnnotations, useHistory, useImageLoader, useZoom, useKeyboardShortcuts
  types/                 annotations.ts (Annotation union), image.ts (ImageDocument)
  utils/                 coordinates.ts, geometry.ts, hitTesting.ts, rough.ts, exportImage.ts
  views/                 LandingView.vue ("/"), EditorView.vue ("/app")
  router/index.ts
```

- `ImageWorkspace.vue` owns the pointer interaction state machine (drag to draw/move/resize).
- `AnnotationOverlay.vue` renders the annotation list plus selection handles inside the SVG.
- `utils/geometry.ts` / `utils/hitTesting.ts` hold pure functions: rects, distance-to-segment, ellipse normalization/resize, point-in-shape hit testing, resize handle math — keep these framework-free and unit-testable.

## Testing conventions

Vitest, `environment: 'node'` (no DOM/jsdom — tests target pure logic in `utils/` and `composables/`, not component rendering). Existing coverage: coordinate conversion round-trips, geometry (segment distance, ellipse resize/normalize, point-in-ellipse), rough.js option building (roughness mapping, dash patterns), and the undo/redo stack. Follow this pattern for new logic: prefer testing pure functions in `utils/`/`composables/` over mounting components.

## Règles — CodeGraph (obligatoire)

@.claude/rules/codegraph.md

## Structure `.claude/`

```
.claude/
  rules/
    codegraph.md          # Règles d'exploration CodeGraph
  settings.json
```