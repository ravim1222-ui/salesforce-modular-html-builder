# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Deploy to a connected Salesforce org (Salesforce CLI v2):**
```bash
sf project deploy start --source-dir force-app
```

**Deploy a single component:**
```bash
sf project deploy start --source-dir force-app/main/default/lwc/modularHtmlCanvas
```

**Authenticate to an org:**
```bash
sf org login web --alias my-org
```

**Open the org in a browser:**
```bash
sf org open
```

**Local browser preview (no org required):**
Open `preview.html` directly in Chrome or Edge. It is a self-contained vanilla-JS replica of the full LWC app and is the fastest way to verify drag-and-drop behaviour without a deploy cycle.

## Architecture

The project is a visual page-builder: a user drags asset tiles from a left-side library panel and drops them onto a central canvas to compose a page, then exports the result as standalone HTML.

### Component tree

```
assetDragDropApp          ← Lightning page shell (exposed to App/Record/Home/Tab pages)
├── assetLibrary          ← drag source (sidebar)
└── modularHtmlCanvas     ← drop target (main area)
```

### Cross-component drag protocol

Drag-and-drop is built on the browser's HTML5 `dataTransfer` API, not LWC custom events, so it works across the shadow-DOM boundary without a shared service:

- **`assetLibrary`** sets `dataTransfer.setData('application/x-asset', JSON)` on `dragstart`. It also fires a `dragasset` custom event (`bubbles: true, composed: true`) so `assetDragDropApp` can track which asset is being dragged.
- **`modularHtmlCanvas`** reads `dataTransfer.getData('application/x-asset')` on `drop` and creates a new section. It uses `_reorderSourceId` (a plain instance variable, not reactive) to distinguish a library-asset drop from an internal section-reorder drop — the two paths share the same `ondrop` handler on the canvas zone.
- Dropping a library asset **onto an existing section** inserts the new section before that section rather than appending it to the end.

### Section data model

Each section on the canvas is a plain JS object created by `buildSection(type, label)` in `modularHtmlCanvas.js`. The `type` field drives all conditional rendering (`isImage`, `isText`, etc.) and the `generateHtmlForSection` export serialiser. The `_sections` array is managed immutably (spread + reassign) to trigger LWC reactivity.

**Supported types:** `image`, `video`, `text` (with `tag` selector: p/h1/h2/h3/blockquote), `button`, `hero`, `code`, `divider`, `grid` (2/3/4 columns).

### Adding a new asset type

1. Add an entry to `ASSET_CATEGORIES` in `assetLibrary.js`.
2. Add a `case` to `buildSection()` in `modularHtmlCanvas.js` returning the section's initial fields plus a boolean flag (`isMyType: true`).
3. Add a `<template if:true={section.isMyType}>` block in `modularHtmlCanvas.html` with inline editors wired via `data-section-id` and `data-field` attributes.
4. Add a `case` to `generateHtmlForSection()` for the export output.
5. Mirror the same `case` in the `buildSectionContent()` function inside `preview.html`.

### Event bus (parent ↔ children)

| Event | Fired by | Handled by | Payload |
|---|---|---|---|
| `dragasset` | `assetLibrary` | `assetDragDropApp` | `{ assetId, assetType, assetLabel, assetCategory }` |
| `sectionsupdated` | `modularHtmlCanvas` | `assetDragDropApp` | `{ count }` |

### API version

All components target **API 59.0** (`sfdx-project.json` + each `js-meta.xml`). Update consistently when bumping.
