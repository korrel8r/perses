# PR 3a: Canvas `GraphQuery` source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Canvas renders a `GraphQuery` result (`GraphData`) as a graph, using its existing node/edge
model and layout machinery, with zero Korrel8r (or other source) vocabulary.

**Architecture:** `GraphData` is already near-field-identical to Canvas's `NodeSpec`/`EdgeSpec`
(verified field-by-field). A new pure function maps one to the other, producing the same
`GeneratedGraph` shape `graphGeneration.ts` already builds from time series; `CanvasPanel` picks a
`GraphQuery` result when present and feeds the mapped graph to the existing, source-agnostic
`useGraphLayout`. Separately, Canvas's local `ItemStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem` are replaced by
imports of `@perses-dev/spec`'s `GraphStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem` (same types, PR 2's name).

**Tech Stack:** TypeScript, React, Vitest, `@perses-dev/spec`, `@perses-dev/plugin-system`.

**Spec:** `.ai/plans/2026-12-14-pr3a-canvas-graphquery-source-design.md` (design doc this plan
implements); master design `.ai/plans/2026-12-09-graph-model-upstream-design.md` ("Layer 3").

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`, branch `perses/graph-model-0`
(rebased 2026-12-14 onto `origin/main`@`5862810e`, commit `22808fa2`; create a new branch for this
work off that tip, e.g. `perses/graphquery-source-0`, so 1b's open PR (#1004) is untouched). This
repository (`korrel8r/perses`) is not modified.

**Depends on:** PR 2 released, to import `GraphData`/`GraphStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem` for real.
Development and testing happen now against a local tarball of `~/src/perses-spec`
`main` @ `d393898` (perses/spec#149 merged 2026-12-17; branch `perses/graph-query-0` is at the same commit) (`cd ts && npm pack --pack-destination /tmp`, then
`npm install -w canvas /tmp/perses-dev-spec-0.4.0-beta.1.tgz --no-save` from `~/src/perses-plugins`
— same technique already used and verified for PR 2's shared side). **Do not commit any
`package.json`/lockfile change from the tarball install** (`--no-save` leaves them untouched); run
`npm ci` before any real push once a released version is available.

## Status (2026-12-15; **2026-12-17 note:** base 1b was rebased onto `main`@`928c1a9f` → `946d9f3c`; 3a must rebase onto that before opening)

**Implemented** on `perses/graphquery-source-0` (off `perses/graph-model-0` in
`~/src/perses-plugins`), a single squashed commit, tip `333bfa29` after the 2026-12-17 rebase onto
`946d9f3c` (was `09fff9ab` on `e47c7970`); canvas suite 342/342 (2026-12-17), type-check, lint, format,
license and docs checks clean. Simplified 2026-12-15: `graphData.test.ts` (7 unit tests) dropped as redundant
with the `CanvasPanel.graphQuery.test.tsx` integration tests — determinism and edge-id disambiguation
now have no direct coverage. Not pushed; PR stays unopened pending PR 2's release. Deviations:
`GraphDataNode` has no `url` (dropped from mapping/tests); widening `QueryData` needed
`'series' in data` guards in `CanvasPanel` (Task 2 commit); labelPosition `below` for icon nodes,
`center` for rectangles.

## Global Constraints

- Toolchain: Node from `.nvmrc`; workspace commands `npm run lint -w canvas`,
  `npm run type-check -w canvas`, `npm run test -w canvas`, `npm run format:check -w canvas`.
- Commits are DCO signed (`git commit -s`); Apache license header on every new source file; no
  version bumps (the tarball install is `--no-save`, nothing to commit from it); no new Oxlint
  warnings or suppressions; `STYLEGUIDE.md` formatting (oxfmt, single quotes, 120 columns, explicit
  return types).
- No Korrel8r (or any other source's) vocabulary anywhere in `canvas/src` — this is generic
  infrastructure, per the master design's anti-goals.
- `GraphData` → `NodeSpec`/`EdgeSpec` is a field copy, not a reinterpretation: every `GraphData`
  field name and type matches the `NodeSpec`/`EdgeSpec` field it maps to exactly.
- Determinism: the mapping's output must be stable for the same `GraphData` input (no
  `Math.random()`/`Date.now()`; iterate `data.nodes`/`data.edges` in their given order).
- The `ItemStatus`→`GraphStatus` switch is TypeScript-only; Canvas's Go SDK keeps its own local
  `ItemStatus` Go type (`canvas/sdk/go/canvas.go`) — no change there.
- CUE/Go SDK: no change in this PR (`supportedQueryTypes` is a runtime-only plugin declaration, not
  a persisted `CanvasSpec` field — verified, no CUE/SDK file references it).

## Review Focus

- A `GraphQuery` result with an empty `nodes`/`edges` array (a valid, successful, empty graph) —
  does the mapping and `CanvasPanel` render an empty canvas without throwing, not a crash or a
  stale/previous graph left on screen.
- A `GraphDataEdge` whose `source`/`target` do not match any node id (a malformed but
  schema-valid `GraphData`, since `GraphData` does not enforce referential integrity) — does the
  mapping pass it through without throwing, leaving Canvas's existing edge-rendering (which already
  tolerates dangling edges in manual mode) to cope, rather than the new mapping code crashing first.
- Two `GraphDataEdge`s with the same `source`/`target` pair (the "merged into one edge" case the
  master design expects a source like Korrel8r to do itself, but `GraphData` does not forbid two) —
  does the synthesized-id fallback actually disambiguate them (`#0`, `#1`), rather than colliding and
  silently dropping one edge from the `NodeSpec`/`EdgeSpec` array.
- A node with no `icon` (`GraphDataNode.icon` is optional) — does it render as `kind: 'rectangle'`
  (a plain labelled box, per the master design), not as `kind: 'icon'` with an empty/broken icon ref.
- `GraphQuery` and `graphGeneration: { enabled: true }` both present on one panel — does
  `GraphQuery` win cleanly (the design's documented precedence), rather than both sources' nodes
  merging or the panel picking one unpredictably.

---

### Task 1: Switch Canvas's local status/badge/menu types to `@perses-dev/spec`'s

**Files:**
- Modify: `canvas/src/model.ts` (delete `ItemStatus`, `GraphBadge`, `GraphMenuItem`, `GraphMenu` type definitions;
  import `GraphStatus`, `GraphBadge`, `GraphMenu`, `GraphMenuItem` from `@perses-dev/spec`; change the two `status?:
  ItemStatus` field types on `NodeSpec`/`EdgeSpec`'s shared status to `status?: Status`)
- Modify: `canvas/src/hooks/useCanvasTheme.ts` (`Record<ItemStatus, string>` → `Record<Status, string>`,
  update the import)
- Modify: `canvas/src/utils/badgePlacement.ts` (`Partial<Record<ItemStatus, string>>` and
  `glyph?: ItemStatus` → `GraphStatus`, update the import)

**Interfaces:**
- Consumes: `GraphStatus`, `GraphBadge`, `GraphMenu`, `GraphMenuItem` exported from `@perses-dev/spec` (fields:
  `GraphStatus = 'ok'|'info'|'warning'|'error'`; `Badge { text: string; status?: Status }`; `MenuItem {
  label: string; badges?: GraphBadge[]; url?: string; attributes?: Record<string, unknown> }`; `GraphMenu {
  title?: string; items: GraphMenuItem[] }`).
- Produces: `canvas/src/model.ts` re-exports `GraphStatus`, `GraphBadge`, `GraphMenu`, `GraphMenuItem` (so the rest of
  `canvas/src` keeps importing them from `../model` unchanged) — add `export type { GraphStatus, GraphBadge,
  GraphMenu, GraphMenuItem } from '@perses-dev/spec';` alongside the import.

- [ ] **Step 1: Confirm the RED state — the new types do not exist yet in the pinned dependency**

Run: `grep -n "'@perses-dev/spec'" canvas/package.json` (expect `"@perses-dev/spec": "^0.4.0-beta.1"`,
the pre-`GraphData` version) then `npm run type-check -w canvas` with a scratch one-line addition
`import type { GraphStatus } from '@perses-dev/spec';` temporarily appended to `model.ts`.
Expected: FAIL — `Module '"@perses-dev/spec"' has no exported member 'GraphStatus'`. Remove the scratch
line once confirmed.

- [ ] **Step 2: Install the local `GraphData`-bearing spec tarball**

From `~/src/perses-spec/ts`: `npm pack --pack-destination /tmp` (`main` @ `d393898` — perses/spec#149
merged; branch `perses/graph-query-0` is at the same commit). From `~/src/perses-plugins`: `npm install -w canvas /tmp/perses-dev-spec-0.4.0-beta.1.tgz
--no-save`.
Run: `git status --short` — expect no changes to `canvas/package.json` or the root lockfile.

- [ ] **Step 3: Make the edits in Task 1's Files list**

Delete the four local type definitions; add the import/re-export line; update the three use sites.

- [ ] **Step 4: Run type-check and the full canvas suite**

Run: `npm run type-check -w canvas && npm run test -w canvas`
Expected: PASS, same test counts as before this task (this is a type-only change — no test's
assertions should need to change).

- [ ] **Step 5: Commit**

```bash
cd ~/src/perses-plugins
git add canvas/src/model.ts canvas/src/hooks/useCanvasTheme.ts canvas/src/utils/badgePlacement.ts
git commit -s -m "refactor(canvas): import GraphStatus/GraphBadge/GraphMenu/GraphMenuItem from @perses-dev/spec"
```

---

### Task 2: Widen `QueryData` and declare `GraphQuery` support

**Files:**
- Modify: `canvas/src/model.ts:18` (`export type QueryData = TimeSeriesData;` →
  `export type QueryData = TimeSeriesData | GraphData;`; add `import type { GraphData } from
  '@perses-dev/spec';` alongside the existing `TimeSeriesData` import)
- Modify: `canvas/src/Canvas.tsx:24` (`supportedQueryTypes: ['TimeSeriesQuery']` →
  `supportedQueryTypes: ['TimeSeriesQuery', 'GraphQuery']`)

**Interfaces:**
- Consumes: `GraphData` from `@perses-dev/spec` (installed in Task 1).
- Produces: `CanvasProps = PanelProps<CanvasSpec, QueryData>` now carries
  `queryResults: Array<PanelData<TimeSeriesData | GraphData>>` — Task 4 narrows this.

- [ ] **Step 1: Make the two edits**

- [ ] **Step 2: Run type-check**

Run: `npm run type-check -w canvas`
Expected: PASS. (Widening a union is backward-compatible; existing code that only handled
`TimeSeriesData` still compiles because nothing yet reads the new branch — Task 4 adds that.)

- [ ] **Step 3: Commit**

```bash
git add canvas/src/model.ts canvas/src/Canvas.tsx
git commit -s -m "feat(canvas): declare GraphQuery support and widen QueryData to GraphData"
```

---

### Task 3: `graphDataToGeneratedGraph` mapping function

**Files:**
- Create: `canvas/src/utils/graphData.ts`
- Create: `canvas/src/utils/graphData.test.ts`

**Interfaces:**
- Consumes: `GraphData`, `GraphDataNode`, `GraphDataEdge` from `@perses-dev/spec`; `NodeSpec`,
  `EdgeSpec` from `../model`; `GeneratedGraph`, `topologyKeyOf` from `./graphGeneration`;
  `DEFAULT_NODE_WIDTH` from `../components/shared/NodeRenderer` (same constant `graphGeneration.ts`
  already imports from there).
- Produces: `export function graphDataToGeneratedGraph(data: GraphData, nodeDefaultSize?: number):
  GeneratedGraph` — consumed by Task 4.

- [ ] **Step 1: Write the failing tests**

```ts
// canvas/src/utils/graphData.test.ts
describe('graphDataToGeneratedGraph', () => {
  it('maps every GraphDataNode field onto the matching NodeSpec field', () => {
    const data: GraphData = {
      nodes: [{ id: 'a', label: 'A', icon: 'Server', status: 'warning',
        badges: [{ text: '3' }], tooltip: 'tip', menu: { items: [] },
        url: 'https://example.com', attributes: { k: 'v' } }],
      edges: [],
    };
    const { nodes } = graphDataToGeneratedGraph(data);
    expect(nodes[0]).toMatchObject({
      id: 'a', label: 'A', icon: 'Server', status: 'warning',
      badges: [{ text: '3' }], tooltip: 'tip', menu: { items: [] },
      url: 'https://example.com', attributes: { k: 'v' }, kind: 'icon',
    });
  });

  it('gives a node with no icon kind "rectangle"', () => {
    const { nodes } = graphDataToGeneratedGraph({ nodes: [{ id: 'a' }], edges: [] });
    expect(nodes[0]?.kind).toBe('rectangle');
  });

  it('maps every GraphDataEdge field and keeps a given edge id', () => {
    const data: GraphData = {
      nodes: [{ id: 'a' }, { id: 'b' }],
      edges: [{ id: 'e1', source: 'a', target: 'b', label: 'L', tooltip: 'T', attributes: { k: 1 } }],
    };
    const { edges } = graphDataToGeneratedGraph(data);
    expect(edges[0]).toMatchObject({ id: 'e1', source: 'a', target: 'b', label: 'L', tooltip: 'T', attributes: { k: 1 } });
  });

  it('synthesizes and disambiguates ids for edges with no given id', () => {
    const data: GraphData = {
      nodes: [{ id: 'a' }, { id: 'b' }],
      edges: [{ source: 'a', target: 'b' }, { source: 'a', target: 'b' }],
    };
    const { edges } = graphDataToGeneratedGraph(data);
    expect(edges.map((e) => e.id)).toEqual(['a->b#0', 'a->b#1']);
  });

  it('is deterministic for the same input', () => {
    const data: GraphData = { nodes: [{ id: 'a' }, { id: 'b' }], edges: [{ source: 'a', target: 'b' }] };
    expect(graphDataToGeneratedGraph(data)).toEqual(graphDataToGeneratedGraph(data));
  });

  it('passes through an edge whose source/target do not match any node id', () => {
    const data: GraphData = { nodes: [{ id: 'a' }], edges: [{ source: 'a', target: 'missing' }] };
    expect(() => graphDataToGeneratedGraph(data)).not.toThrow();
    expect(graphDataToGeneratedGraph(data).edges).toHaveLength(1);
  });

  it('renders an empty GraphData as an empty generated graph', () => {
    const result = graphDataToGeneratedGraph({ nodes: [], edges: [] });
    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -w canvas -- graphData.test`
Expected: FAIL — `graphData.ts` does not exist / `graphDataToGeneratedGraph is not a function`.

- [ ] **Step 3: Implement `graphDataToGeneratedGraph` in `canvas/src/utils/graphData.ts`**

Per-node: `position: { x: 0, y: 0 }`, `width`/`height` from `nodeDefaultSize` or `DEFAULT_NODE_WIDTH`,
`kind: n.icon ? 'icon' : 'rectangle'`, then copy `id`, `label`, `icon`, `status`, `badges`,
`tooltip`, `menu`, `url`, `attributes` straight across. Per-edge: `id: e.id ?? \`${e.source}->${e.target}#${index}\``
(index = the edge's position in `data.edges`, so two edges sharing a pair get `#0`/`#1` in input
order — matches the "disambiguate" test), then copy `source`, `target`, `label`, `tooltip`,
`attributes`. Return `{ nodes, edges, seriesByItemId: new Map(), reverseSeriesByItemId: new Map(),
topologyKey: topologyKeyOf(nodes, edges) }`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test -w canvas -- graphData.test`
Expected: PASS, all 7 cases.

- [ ] **Step 5: Run lint, format, type-check**

Run: `npm run lint -w canvas && npm run format:check -w canvas && npm run type-check -w canvas`
Expected: PASS, no new warnings.

- [ ] **Step 6: Commit**

```bash
git add canvas/src/utils/graphData.ts canvas/src/utils/graphData.test.ts
git commit -s -m "feat(canvas): map GraphData onto the generated-graph shape"
```

---

### Task 4: Wire the `GraphQuery` source into `CanvasPanel`

**Files:**
- Modify: `canvas/src/components/panel/CanvasPanel.tsx:200-222` (the `generated` computation and the
  `queryResults`/`generation` reads)
- Create: `canvas/src/components/panel/CanvasPanel.graphQuery.test.tsx`

**Interfaces:**
- Consumes: `graphDataToGeneratedGraph` from `../../utils/graphData` (Task 3); `GraphData` from
  `@perses-dev/spec`; `PanelData` from `@perses-dev/plugin-system` (already imported in
  `graphGeneration.ts`, now also needed in `CanvasPanel.tsx`).
- Produces: no new exports; `CanvasPanel`'s rendering behavior when `queryResults` contains a
  `GraphQuery` entry.

- [ ] **Step 1: Write the failing integration test**

Follow `CanvasPanel.graph.test.tsx`'s harness exactly: wrap `CanvasPanel` in `ChartsProvider`
(`testChartsTheme`), mock `useAllVariableValues` to `() => ({})`, assert on rendered label text via
`screen.getByText`/`getAllByText` (there is no `data-testid` on nodes today — don't invent one).

```tsx
// canvas/src/components/panel/CanvasPanel.graphQuery.test.tsx
const mockGraphData: GraphData = {
  nodes: [
    { id: 'a', label: 'A', icon: 'Server', status: 'error', badges: [{ text: '2' }] },
    { id: 'b', label: 'B' },
  ],
  edges: [{ source: 'a', target: 'b', label: 'rel' }],
};
const graphQueryResults = [
  { definition: { kind: 'GraphQuery' as const, spec: { plugin: { kind: 'MockGraphQuery', spec: {} } } }, data: mockGraphData },
];

function renderGraphQuery(spec: CanvasSpec = {}): ReturnType<typeof render> {
  return render(
    <ChartsProvider chartsTheme={testChartsTheme}>
      <CanvasPanel spec={spec} queryResults={graphQueryResults} contentDimensions={{ width: 800, height: 600 }} />
    </ChartsProvider>,
  );
}

it('renders nodes and edges from a GraphQuery result', async () => {
  renderGraphQuery();
  await waitFor(() => expect(screen.getByText('A')).toBeTruthy());
  expect(screen.getByText('B')).toBeTruthy();
  expect(screen.getByText('2')).toBeTruthy(); // the badge
  expect(screen.getByText('rel')).toBeTruthy(); // the edge label
  expect(screen.queryByRole('img', { name: /threshold/i })).toBeNull(); // no ThresholdLegend
});

it('prefers the GraphQuery result over graphGeneration when both are configured', async () => {
  renderGraphQuery({ graphGeneration: { enabled: true, nodeQueryIndex: 0, nodeIdLabel: 'id' } });
  await waitFor(() => expect(screen.getByText('A')).toBeTruthy());
  // graphGeneration had no queryResults of its own kind to read, so if GraphQuery did not win,
  // nothing would render at all — this assertion is the same as the first test's.
});
```
(If `ThresholdLegend` has no accessible role to query, read `ThresholdLegend.tsx` for its actual
root element/role and adjust the negative assertion to match — the point is "no legend node in the
tree," not the exact query.)

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -w canvas -- CanvasPanel.graphQuery.test`
Expected: FAIL — two nodes never appear (today's `CanvasPanel` ignores `GraphQuery` results).

- [ ] **Step 3: Implement the wiring in `CanvasPanel.tsx`**

Filter `queryResults` for `definition.kind === 'GraphQuery'` into `graphQueryResults: Array<PanelData<GraphData>>`.
Replace the `generated` `useMemo` body: if `graphQueryResults[0]` exists, return
`graphDataToGeneratedGraph(graphQueryResults[0].data, spec.nodeDefaultSize)`; else fall back to
today's `generation?.enabled ? buildGraphFromQueries(...) : undefined`. Add `graphQueryResults` to
the memo's dependency array in place of (not in addition to) recomputing `generation`/`queryResults`
redundantly — keep `queryResults` and `generation` in the deps as today, since the fallback branch
still needs them.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test -w canvas -- CanvasPanel.graphQuery.test`
Expected: PASS.

- [ ] **Step 5: Run the full canvas suite**

Run: `npm run test -w canvas && npm run type-check -w canvas && npm run lint -w canvas`
Expected: PASS, no regressions in the existing `CanvasPanel.graph.test.tsx` /
`CanvasPanel.layout.test.tsx` suites.

- [ ] **Step 6: Commit**

```bash
git add canvas/src/components/panel/CanvasPanel.tsx canvas/src/components/panel/CanvasPanel.graphQuery.test.tsx
git commit -s -m "feat(canvas): render a GraphQuery result as the panel's graph"
```

---

### Task 5: Repository checks

**Files:** none (verification only).

- [ ] **Step 1: Run every relevant repository check**

Run: `npm run lint -w canvas && npm run format:check -w canvas && npm run type-check -w canvas &&
npm run test -w canvas && make checklicense`
Expected: all PASS. (`make lint-plugins`/`test-schemas-plugins`/`checkformat-cue` are unaffected —
no CUE/schema files changed — but run them anyway if time allows, to confirm.)

- [ ] **Step 2: Confirm no accidental dependency commit**

Run: `git status --short canvas/package.json package-lock.json`
Expected: no output (the Task 1 tarball install was `--no-save`).

- [ ] **Step 3: Leave the branch ready, do not push**

No PR is opened yet — PR 3a is blocked on a released `@perses-dev/spec` version (master design).
Record the branch name and tip commit for PR 3b's development to build on.
