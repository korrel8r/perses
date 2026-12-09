# PR 1b: Canvas Graph Model and Renderer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the Canvas panel's node/edge model and renderer with the generic features a rich data-driven graph needs — status, badges, emphasis, tooltips, disabled items, context menus, resolved links, edge labels, and a layered layout — without introducing any source-specific vocabulary.

**Architecture:** Additive, optional fields on the existing `NodeSpec`/`EdgeSpec`/`CanvasSpec` in `canvas/src/model.ts`, rendered by new focused components under `src/components/shared/` and `src/components/panel/`, wired into the existing `PanelNodeLayer`/`PanelEdgeLayer`. A second layout (`@dagrejs/dagre`, lazy-loaded) sits beside the existing force layout, which stays the default. Links come from the host via `useLinkResolver()` (PR 1a) and are sanitized before use. Every change lands across runtime, CUE schema, Go SDK, docs and tests.

**Tech Stack:** TypeScript, React 18/19, SVG, MUI, `@dagrejs/dagre`, vitest + `@testing-library/react`, Playwright, CUE, Go.

**Spec:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` (sections "Goals", "Anti-goals", "Constraints", "Current state", "Layer 1+2 — PR 1")

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`. Depends on PR 1a being released (`@perses-dev/plugin-system` exporting `useLinkResolver`).

## Global Constraints

- Node.js from `.nvmrc`, npm from `package.json`. Workspace commands: `npm run lint -w canvas`, `npm run type-check -w canvas`, `npm run test -w canvas`.
- Before completion: `npm run lint`, `npm run format:check`, `npm run type-check`, `npm run test`, plus `make lint-plugins`, `make test-schemas-plugins`, `make golangci-lint`, `make checkformat-cue`, `make checklicense`, `make checkdocs`.
- Commits are DCO signed: `git commit -s`.
- Every new spec field is **optional**; a spec with none of them must render exactly as it does today. Existing `CanvasSpec`, its CUE schema and its Go SDK are persisted contracts.
- `layout.kind` defaults to `'force'`; the existing deterministic force simulation (`src/utils/graphLayout.ts`) is unchanged.
- Determinism: both layouts must produce identical positions for the same topology regardless of input ordering (sort by node id, as `graphLayout.ts` does).
- No source-specific vocabulary (class, domain, rule, goal, neighbour, correlation) in any identifier, comment, schema field or doc sentence.
- New source files carry the Apache license header; no version bumps; no new Oxlint warnings; `STYLEGUIDE.md` formatting (oxfmt, single quotes, 120 columns, explicit return types).
- Host-returned URLs are always passed through `sanitizeUrl` from `@perses-dev/components` and interpolated with `replaceVariablesInString`, as `PanelNodeLayer` does today.

## Review Focus

- A node whose `menu` is empty or absent, and whose link does not resolve: left click must do nothing at all — no empty popover, no pointer cursor. Covered in Task 5.
- A resolver returning `javascript:`/`data:` URLs: must not navigate, mirroring the existing `PanelNodeLayer` sanitization tests. Covered in Task 5.
- A graph with parallel edges between the same pair of nodes, and self-edges: must render distinguishably rather than overlapping into one line. Covered in Task 6.
- A disabled node: must ignore clicks, open no menu, and still show its reason to the user. Covered in Task 4.
- A graph large enough to be slow (hundreds of nodes) and one with cycles: the layered layout must terminate and stay deterministic. Covered in Task 7.

---

### Task 1: Model, schema and SDK contract

**Files:**
- Modify: `canvas/src/model.ts`
- Create: `canvas/src/model.test.ts` additions (same file, new `describe` blocks)
- Modify: `canvas/schemas/panels/canvas/canvas.cue`
- Modify: `canvas/sdk/go/canvas.go`

**Interfaces:**
- Produces, from `canvas/src/model.ts`:

```ts
export type ItemStatus = 'ok' | 'info' | 'warning' | 'error';
export type BadgePosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface Badge { text: string; status?: ItemStatus; position?: BadgePosition }

export interface MenuItem {
  id: string;
  label: string;
  description?: string;
  badges?: Badge[];
  copyText?: string;
  attributes?: Record<string, unknown>;
}

export interface GraphLayoutSpec { kind: 'force' | 'layered'; direction?: 'TB' | 'LR' }

// added to NodeSpec: badges?, status?, emphasis?: 'primary' | 'secondary', tooltip?,
//                    disabled?, disabledReason?, menu?, attributes?
// added to EdgeSpec: label?, status?, tooltip?, attributes?
// added to CanvasSpec: layout?: GraphLayoutSpec

export function isInteractive(node: NodeSpec): boolean; // false when node.disabled
```

- [ ] **Step 1: Write the failing test**

In `canvas/src/model.test.ts`:

```ts
describe('isInteractive', () => {
  it('returns true for a node with no disabled flag', ...)
  it('returns false for a disabled node even when it has a menu', ...)
  it('returns false for a disabled node with a url', ...)
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -w canvas -- model`
Expected: FAIL, `isInteractive` is not exported.

- [ ] **Step 3: Add the types and `isInteractive` to `canvas/src/model.ts`**

All new fields optional, in the Interfaces block above. Doc-comment each: `status` is the item's own severity (border/halo colour), `emphasis` marks items the data considers focal, `attributes` is never rendered and exists to be handed to the link resolver.

- [ ] **Step 4: Mirror the fields in the CUE schema**

In `canvas/schemas/panels/canvas/canvas.cue`: `#itemStatus: "ok" | "info" | "warning" | "error"`, `#badge`, `#menuItem`, `#graphLayout: { kind: "force" | "layered", direction?: "TB" | "LR" }`, and the new optional fields on `#node`, `#edge` and `spec`. `attributes?: [string]: _`.

- [ ] **Step 5: Mirror the fields in the Go SDK**

In `canvas/sdk/go/canvas.go`: `ItemStatus`, `BadgePosition`, `Badge`, `MenuItem`, `GraphLayoutSpec` types with the same JSON tags and `omitempty`, the new fields on `NodeSpec`/`EdgeSpec`, and `func WithLayout(layout GraphLayoutSpec) Option` following the existing `WithGraphGeneration` pattern.

- [ ] **Step 6: Run tests and schema checks**

Run: `npm run test -w canvas -- model && npm run type-check -w canvas && make test-schemas-plugins && make checkformat-cue && make golangci-lint`
Expected: all PASS.

- [ ] **Step 7: Commit**

```bash
git add canvas/src/model.ts canvas/src/model.test.ts canvas/schemas canvas/sdk
git commit -s -m "feat(canvas): add status, badge, menu and layout fields to the graph model"
```

---

### Task 2: Node decorations (status, badges, emphasis)

**Files:**
- Create: `canvas/src/components/shared/NodeDecorations.tsx`, `canvas/src/components/shared/NodeDecorations.test.tsx`
- Modify: `canvas/src/components/shared/NodeRenderer.tsx`
- Modify: `canvas/src/hooks/useCanvasTheme.ts` (status colours)

**Interfaces:**
- Consumes: `Badge`, `ItemStatus`, `NodeSpec` (Task 1).
- Produces:

```tsx
export function NodeDecorations(props: { node: NodeSpec; scale: number }): ReactElement | null;
export function statusColor(status: ItemStatus | undefined, theme: CanvasTheme): string | undefined;
```

`NodeRenderer` renders `<NodeDecorations>` after the node shape, inside the node's transform group.

- [ ] **Step 1: Write the failing tests**

```tsx
it('renders nothing for a node with no status, badges or emphasis', ...)
it('renders one badge per entry with its text', ...)
it('places badges at their requested corners and defaults to top-right', ...)
it('colours a badge by its status', ...)
it('draws a status outline on the node shape', ...)
it('marks an emphasis=primary node distinctly from secondary', ...)
it('keeps badge size constant as the zoom scale changes', ...) // counter-scales by 1/scale
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- NodeDecorations`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `NodeDecorations` and `statusColor`**

SVG only (circle/rect + text per badge), positioned from the node's width/height. Status colours come from `useCanvasTheme` using the MUI palette's `success`/`info`/`warning`/`error`, so dark mode works; `emphasis` renders as a stroke weight/halo, never as a hard-coded colour.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -w canvas -- NodeDecorations NodeRenderer`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add canvas/src/components/shared/NodeDecorations.tsx canvas/src/components/shared/NodeDecorations.test.tsx canvas/src/components/shared/NodeRenderer.tsx canvas/src/hooks/useCanvasTheme.ts
git commit -s -m "feat(canvas): render node status, badges and emphasis"
```

---

### Task 3: Tooltips for nodes and edges

**Files:**
- Create: `canvas/src/components/panel/ItemTooltip.tsx`, `canvas/src/components/panel/ItemTooltip.test.tsx`
- Modify: `canvas/src/components/panel/PanelNodeLayer.tsx`, `canvas/src/components/panel/PanelEdgeLayer.tsx`

**Interfaces:**
- Consumes: `NodeSpec.tooltip`, `EdgeSpec.tooltip`, `NodeSpec.disabledReason` (Task 1).
- Produces:

```tsx
export function ItemTooltip(props: { text: string; children: ReactElement }): ReactElement;
export function tooltipText(item: { tooltip?: string; disabledReason?: string }): string | undefined;
```

`tooltipText` returns `disabledReason` when set, else `tooltip`, else `undefined`.

- [ ] **Step 1: Write the failing tests**

```tsx
describe('tooltipText', () => {
  it('prefers disabledReason over tooltip', ...)
  it('returns tooltip when there is no disabledReason', ...)
  it('returns undefined when neither is set', ...)
});
describe('ItemTooltip', () => {
  it('shows the text on hover', ...)
  it('shows the text on keyboard focus', ...)
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- ItemTooltip`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `ItemTooltip` and `tooltipText`, and wrap nodes and edges**

MUI `Tooltip` around the SVG group; plain text only. Wrap only when `tooltipText` returns a value, so untooltipped items keep today's DOM.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -w canvas -- ItemTooltip PanelNodeLayer PanelEdgeLayer`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add canvas/src/components/panel/ItemTooltip.tsx canvas/src/components/panel/ItemTooltip.test.tsx canvas/src/components/panel/PanelNodeLayer.tsx canvas/src/components/panel/PanelEdgeLayer.tsx
git commit -s -m "feat(canvas): show tooltips on nodes and edges"
```

---

### Task 4: Context menu

**Files:**
- Create: `canvas/src/components/panel/ItemMenu.tsx`, `canvas/src/components/panel/ItemMenu.test.tsx`
- Modify: `canvas/src/components/panel/PanelNodeLayer.tsx`

**Interfaces:**
- Consumes: `MenuItem`, `isInteractive` (Task 1); `ItemTooltip` (Task 3).
- Produces:

```tsx
export interface ItemMenuProps {
  items: MenuItem[];
  anchor: { x: number; y: number } | null;
  hrefFor: (item: MenuItem) => string | undefined;   // supplied by Task 5
  onClose: () => void;
}
export function ItemMenu(props: ItemMenuProps): ReactElement | null;
```

- [ ] **Step 1: Write the failing tests**

```tsx
it('renders nothing when anchor is null', ...)
it('renders one entry per item with its label, description and badges', ...)
it('renders an entry with a resolved href as a link', ...)
it('renders an entry that resolves to nothing and has no copyText as disabled', ...)
it('copies copyText to the clipboard and reports success', ...)
it('reports failure when the clipboard write rejects', ...)
it('closes on Escape and returns focus to the opener', ...)
it('moves between entries with arrow keys', ...)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- ItemMenu`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `ItemMenu`**

MUI `Menu`/`MenuItem` anchored at a virtual element from `anchor`. Clipboard feedback is announced in a polite live region as well as shown, so it is not colour/visual-only.

- [ ] **Step 4: Wire node interaction in `PanelNodeLayer`**

Right click on a node (`onContextMenu`, `preventDefault`) opens the menu; left click opens it only when the node has no link; `isInteractive(node) === false` suppresses both and leaves the node without a pointer cursor.

- [ ] **Step 5: Write and run the interaction tests**

In `PanelNodeLayer.test.tsx`: `it('opens the menu on right click', ...)`, `it('does not open a menu for a disabled node', ...)`, `it('does not open an empty menu', ...)`.
Run: `npm run test -w canvas -- ItemMenu PanelNodeLayer`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add canvas/src/components/panel/ItemMenu.tsx canvas/src/components/panel/ItemMenu.test.tsx canvas/src/components/panel/PanelNodeLayer.tsx
git commit -s -m "feat(canvas): add a context menu for graph items"
```

---

### Task 5: Link resolution

**Files:**
- Create: `canvas/src/utils/itemLinks.ts`, `canvas/src/utils/itemLinks.test.ts`
- Modify: `canvas/src/components/panel/PanelNodeLayer.tsx`, `canvas/src/components/panel/PanelEdgeLayer.tsx`
- Modify: `canvas/package.json` (peer dependency range unchanged; no new dependency)

**Interfaces:**
- Consumes: `useLinkResolver`, `LinkableItem` from `@perses-dev/plugin-system` (PR 1a); `MenuItem`, `NodeSpec`, `EdgeSpec` (Task 1).
- Produces:

```ts
export type ItemRole = 'node' | 'edge' | 'menu-item';
export function useItemHref(): (role: ItemRole, item: { id: string; label?: string; attributes?: Record<string, unknown> }) => string | undefined;
```

Returns the sanitized, variable-interpolated URL, or `undefined`. `source.pluginKind` is `'Canvas'`; `source.datasourceName` is omitted in this PR (filled in by PR 3 when items come from a query).

- [ ] **Step 1: Write the failing tests**

```ts
it('returns the resolver URL for a node', ...)
it('returns undefined when no resolver is mounted', ...)
it('returns undefined when the resolver declines', ...)
it('passes id, label, attributes and role to the resolver', ...)
it.each(['javascript:alert(1)', ' JaVa\tScRiPt:alert(1)', 'data:text/html,<script>alert(1)</script>'])('rejects the unsafe URL %j', ...)
it('interpolates dashboard variables in the resolved URL', ...)
it('prefers an authored node url over the resolver', ...)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- itemLinks`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `useItemHref`**

`useLinkResolver()` → `replaceVariablesInString` → `sanitizeUrl`, in that order, matching the existing handler in `PanelNodeLayer`.

- [ ] **Step 4: Render nodes, edges and menu entries as links**

Resolved items become anchors (so middle-click and open-in-new-tab work) rather than click handlers. `PanelNodeLayer` calls `const href = useItemHref()` once and passes `hrefFor={(item) => href('menu-item', item)}` to `ItemMenu`. An item with no href and no menu gets no pointer cursor and no click handler.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm run test -w canvas -- itemLinks PanelNodeLayer PanelEdgeLayer ItemMenu`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add canvas/src/utils/itemLinks.ts canvas/src/utils/itemLinks.test.ts canvas/src/components/panel
git commit -s -m "feat(canvas): resolve item links through the host link resolver"
```

---

### Task 6: Edge labels, status and parallel edges

**Files:**
- Modify: `canvas/src/components/panel/PanelEdgeLayer.tsx`, `canvas/src/components/shared/EdgeLines.tsx`, `canvas/src/utils/edgeUtils.ts`
- Modify: `canvas/src/utils/edgeUtils.test.ts`

**Interfaces:**
- Consumes: `EdgeSpec.label`, `EdgeSpec.status` (Task 1); `statusColor` (Task 2).
- Produces:

```ts
export function parallelEdgeOffset(edges: EdgeSpec[], edgeId: string): number;
```

Offset in pixels perpendicular to the straight line between endpoints: `0` for a lone edge, symmetric fan for parallel ones, keyed by the edge's index among edges sharing the same unordered endpoint pair (sorted by edge id for determinism).

- [ ] **Step 1: Write the failing tests**

```ts
it('returns 0 for the only edge between two nodes', ...)
it('fans parallel edges symmetrically around the centre line', ...)
it('treats A→B and B→A as the same pair', ...)
it('is stable under input reordering', ...)
it('returns a non-zero offset for a self-edge so it renders as a loop', ...)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- edgeUtils`
Expected: FAIL, `parallelEdgeOffset` is not exported.

- [ ] **Step 3: Implement `parallelEdgeOffset` and apply it, plus edge labels and status colour**

`EdgeSpec.label` renders through the existing `EdgeLabel` at the existing midpoint; `status` overrides the threshold stroke colour via `statusColor`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -w canvas -- edgeUtils PanelEdgeLayer EdgeLines`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add canvas/src/components/panel/PanelEdgeLayer.tsx canvas/src/components/shared/EdgeLines.tsx canvas/src/utils/edgeUtils.ts canvas/src/utils/edgeUtils.test.ts
git commit -s -m "feat(canvas): label edges and separate parallel edges"
```

---

### Task 7: Layered layout

**Files:**
- Create: `canvas/src/utils/layeredLayout.ts`, `canvas/src/utils/layeredLayout.test.ts`
- Modify: `canvas/src/components/panel/CanvasPanel.tsx`
- Modify: `canvas/package.json` (add `@dagrejs/dagre` to `dependencies`)

**Interfaces:**
- Consumes: `GraphLayoutSpec` (Task 1), existing `layoutGraph(nodes, edges, options)` from `src/utils/graphLayout.ts`.
- Produces:

```ts
export async function layeredLayout(nodes: NodeSpec[], edges: EdgeSpec[], direction: 'TB' | 'LR'): Promise<NodeSpec[]>;
```

Async because dagre is imported with a dynamic `import()` so it is code-split out of the default bundle. Returns nodes in input order with new `position` values.

- [ ] **Step 1: Write the failing tests**

```ts
it('places a two-node chain with the target below the source for TB', ...)
it('places a two-node chain with the target right of the source for LR', ...)
it('produces identical positions when the input arrays are reordered', ...)
it('terminates and positions every node for a cyclic graph', ...)
it('positions 300 nodes within the test timeout', ...)
it('returns the single node at the origin', ...)
it('leaves input nodes unmutated', ...)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- layeredLayout`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement `layeredLayout`**

Dagre multigraph, `rankdir` from `direction`, node sizes from each node's width/height, `nodesep` 12 and `ranksep` 16 as starting values; feed nodes and edges in id-sorted order and map positions back onto the input order.

- [ ] **Step 4: Select the layout in `CanvasPanel`**

`spec.layout?.kind === 'layered'` uses `layeredLayout` (awaited in an effect, previous positions retained while it loads); anything else keeps `layoutGraph`. Memoize on the existing topology key plus `direction`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm run test -w canvas -- layeredLayout CanvasPanel && npm run type-check -w canvas`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add canvas/src/utils/layeredLayout.ts canvas/src/utils/layeredLayout.test.ts canvas/src/components/panel/CanvasPanel.tsx canvas/package.json package-lock.json
git commit -s -m "feat(canvas): add an optional layered graph layout"
```

---

### Task 8: Layout settings and direction control

**Files:**
- Create: `canvas/src/components/settings/GraphLayoutSettings.tsx`, `canvas/src/components/settings/GraphLayoutSettings.test.tsx`
- Modify: `canvas/src/components/settings/GlobalSettingsEditor.tsx`
- Modify: `canvas/src/components/panel/ZoomControls.tsx`

**Interfaces:**
- Consumes: `GraphLayoutSpec` (Task 1), `CanvasSpecEditorProps`.
- Produces:

```tsx
export function GraphLayoutSettings(props: CanvasSpecEditorProps): ReactElement;
```

`ZoomControls` gains optional `onToggleDirection?: () => void` and `direction?: 'TB' | 'LR'`; the button renders only when both are supplied.

- [ ] **Step 1: Write the failing tests**

```tsx
it('defaults to Force when the spec has no layout', ...)
it('writes layout.kind when the user picks Layered', ...)
it('shows the direction control only for Layered', ...)
it('writes layout.direction when the user picks Left to right', ...)
it('removes the layout field when the user returns to Force', ...)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w canvas -- GraphLayoutSettings`
Expected: FAIL, module not found.

- [ ] **Step 3: Implement the settings section and the toolbar toggle**

`SelectField` as used by the existing settings components; add the section to `GlobalSettingsEditor` next to `GraphGenerationSettings`. The toolbar toggle writes the same `spec.layout.direction`, so direction is spec state and nothing is stored per browser.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test -w canvas -- GraphLayoutSettings GlobalSettingsEditor ZoomControls`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add canvas/src/components/settings canvas/src/components/panel/ZoomControls.tsx
git commit -s -m "feat(canvas): choose the graph layout and direction"
```

---

### Task 9: End-to-end fixture, docs and repository checks

**Files:**
- Create: `canvas/src/components/panel/CanvasPanel.graph.test.tsx`
- Create: `e2e/src/tests/canvas/canvas-graph.spec.ts`, `e2e/src/data/projects/` dashboard fixture for it
- Modify: `docs/canvas/model.md`, `docs/canvas/README.md`, `canvas/README.md`

**Interfaces:**
- Consumes: everything from Tasks 1–8.
- Produces: no new exports.

- [ ] **Step 1: Write the integration test**

`CanvasPanel.graph.test.tsx` renders one spec that uses every new field together — a directed, multi-layer graph of ~12 nodes with icons, counts as badges, mixed statuses, one `emphasis: 'primary'` node, one disabled node with a reason, per-node menus with `copyText`, labelled parallel edges, and `layout: { kind: 'layered', direction: 'TB' }`. Shape it like a real correlation graph (derived from `~/src/korrel8r/perses/testdata/`, with all source-specific names replaced by generic ones). Assertions: every node renders with its badges, the disabled node opens no menu, a right click on an enabled node lists its entries, and layered positions put targets below sources.

- [ ] **Step 2: Run it**

Run: `npm run test -w canvas`
Expected: PASS.

- [ ] **Step 3: Write the Playwright test**

`e2e/src/tests/canvas/canvas-graph.spec.ts`, following the structure of `e2e/src/tests/table`: load a dashboard whose Canvas panel uses the fixture spec, right-click a node, assert the menu lists its entries, press Escape, assert the menu closes.

- [ ] **Step 4: Document the new model**

In `docs/canvas/model.md`: the new node and edge fields with a worked example, the layout section (force vs layered, when to pick which), and a "Links" section stating that item links come from the embedding application's link resolver and that without one there is no navigation. Update `docs/canvas/README.md` and `canvas/README.md` intros to mention data-driven graphs with decorations and menus.

- [ ] **Step 5: Run every repository check**

Run: `npm run lint && npm run format:check && npm run type-check && npm run test && make lint-plugins && make test-schemas-plugins && make golangci-lint && make checkformat-cue && make checklicense && make checkdocs`
Expected: all PASS.

- [ ] **Step 6: Commit and open the PR**

```bash
git add canvas docs e2e
git commit -s -m "test(canvas): cover the graph model end to end; docs"
```

PR description: the features, the "all fields optional, force stays the default" compatibility statement, the new `@dagrejs/dagre` dependency and why it is lazy-loaded, the dependency on `useLinkResolver` from `perses/shared`, and a link to the RFC issue. Do not mention Korrel8r as a requirement; cite it only as the motivating downstream consumer if asked.
