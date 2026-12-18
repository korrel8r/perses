# PR 3a: Canvas `GraphQuery` source (`perses/plugins`, `canvas` workspace) — Design

Date: 2026-12-14. Status: design, not yet approved.

**Master design:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` ("Layer 3 — PR 2" describes
the mapping in prose; the master design's sequencing table assigns the Canvas-side consumption of
`GraphQuery` to PR 3, alongside the Korrel8r plugins — this document splits that into its own PR
because it is generic Canvas work with no Korrel8r vocabulary, independently reviewable and testable
before any Korrel8r plugin exists).

**Split from:** the original PR 3 design treated this as "a one-line change in `canvas/src/Canvas.tsx`."
A builder check found that understated it: no code today maps `GraphData` onto Canvas's node/edge
model. Decided 2026-12-14: split into **3a** (this document, Canvas-only, generic) landing first,
then **3b** (`.ai/plans/2026-12-14-pr3b-korrel8r-plugins-design.md`: Korrel8r datasource + query
plugin) consuming it — the same shape PR 1 took (1a/1b/1c) when one PR tried to do two kinds of
work.

**Depends on:** PR 2 released, for the same reason PR 3b does — `GraphData` must be a real,
published type to import. Development and testing happen now against the local spec tarball
(`~/src/perses-spec` `main` @ `d393898` — perses/spec#149 merged 2026-12-17), same technique as PR 2's shared side.

**Branch base:** `perses/graph-model-0` (2026-12-14: rebased onto `origin/main`@`5862810e`, which
already includes the icons commit `29810387` — merged upstream, perses/plugins#1005 — so 1b's commit,
now `22808fa2`, and the icon names this PR's fixtures use (`ChartGantt`, `Harddisk`, etc.) are both
on one branch; the earlier combined dev branch `perses+graph+icons` is no longer needed).

## Intent

Canvas already renders two kinds of graph: **manual** (authored `spec.nodes`/`spec.edges`) and
**generated** (`graphGeneration`: nodes/edges inferred from time-series labels by
`utils/graphGeneration.ts`). This PR adds a third: **query-sourced**, where a `GraphQuery` plugin's
result — `GraphData` — supplies the nodes and edges directly, no inference. This is the last piece
that lets Korrel8r (or any other `GraphQuery` source) render through stock Canvas with zero
Korrel8r-specific code in the panel.

## Why this is smaller than it first looked

The builder check worried this meant teaching `useGraphLayout` a third source. It doesn't:
`useGraphLayout(spec, generated, contentDimensions)` already takes a `GeneratedGraph` — plain
`NodeSpec[]`/`EdgeSpec[]` with no positions — and lays it out via `force` or the layered layout,
with no awareness of where those arrays came from (`graphGeneration.ts`'s `buildGraphFromQueries`
already builds exactly this shape from time series). The real work is one pure function,
`GraphData` → that same `NodeSpec[]`/`EdgeSpec[]` shape, plus wiring `CanvasPanel` to call it when a
`GraphQuery` result is present. No change to `useGraphLayout`, `graphLayout.ts`, or `layeredLayout.ts`
is needed.

## Goals

- `Canvas.tsx`: `supportedQueryTypes: ['TimeSeriesQuery', 'GraphQuery']`.
- `CanvasProps`/`QueryData` widened from `TimeSeriesData` to `TimeSeriesData | GraphData`, following
  the `table` plugin's precedent exactly (`TableProps = PanelProps<TableOptions, TimeSeriesData |
  JsonData>`, `table-data-utils.ts`'s `r.definition.kind === 'JsonQuery'` filter).
- A new pure function, `graphDataToGeneratedGraph` (or similar; naming left to the builder),
  producing the same `GeneratedGraph` shape `buildGraphFromQueries` does (`nodes: NodeSpec[]`,
  `edges: EdgeSpec[]`, empty `seriesByItemId`/`reverseSeriesByItemId` since `GraphData` carries no
  time series, `topologyKey`), from one `GraphData` result.
- `CanvasPanel` picks the `GraphQuery` result when one exists, builds the generated graph from it,
  and feeds it to the existing `useGraphLayout` exactly as `graphGeneration` results are today.
- A test fixture exercising a `GraphQuery` definition end-to-end through `CanvasPanel` (mock
  `GraphData` with a node per `NodeSpec` field this PR populates, a badge, a status, a menu, an
  `attributes` map) — same spirit as PR 1b's Task 9 fixture, but query-sourced instead of
  authored/generated.
- No Korrel8r vocabulary anywhere (constraint inherited from the master design's anti-goals).
- An empty graph (no nodes, or null node list) shows a centered "Graph is empty." notice over the
  still-pannable canvas, so the user can tell an empty result from a failed or pending operation.
- Canvas's local `ItemStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem` (`model.ts`) are deleted and replaced with
  imports of `GraphStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem` from `@perses-dev/spec` (PR 2 plan's already-recorded
  decision: "`GraphStatus`, not `ItemStatus`... Canvas keeps `ItemStatus` until PR 3 switches it to the
  spec types" — this PR is that switch). No new dependency: `canvas/package.json` already depends on
  `@perses-dev/spec` (`model.ts` already imports `TimeSeriesData` from it).

## Non-goals

- **Threshold-driven colour/size.** Per the master design's PR 2 section: "Threshold colour/size
  does not apply to `GraphData` sources; items are coloured by `status` and decorated by badges."
  `graphDataToGeneratedGraph` never sets `colorMode`/`sizeMode`/`queryIndex`; the existing threshold
  machinery (`sizedSpec` in `CanvasPanel.tsx`, `ThresholdLegend`) simply has nothing to act on for
  these nodes and renders no legend when `spec.thresholds` is unset.
- **Mixing a `GraphQuery` result with manual or generated nodes in one panel.** A panel has one
  active source; when a `GraphQuery` definition is present, it is authoritative (same precedence
  `graphGeneration` already has over authored nodes when `enabled: true`). Authoring both a
  `GraphQuery` and `graphGeneration: { enabled: true }` is not a supported combination; behaviour in
  that case is left to the builder (likely: `GraphQuery` wins, since it is query data and
  `graphGeneration` is spec config).
- **CUE/Go SDK schema changes.** `supportedQueryTypes` is a runtime-only plugin declaration, not a
  persisted `CanvasSpec` field (verified: no CUE/SDK file references `supportedQueryTypes` or
  `TimeSeriesQuery` today). No schema or SDK change is needed for this PR.
- **Multiple `GraphQuery` definitions in one panel.** Like `graphGeneration` (which reads one
  `nodeQueryIndex`), this PR uses the first `GraphQuery` result only; combining several is future
  work if a need appears.
- **Edge `url`.** `EdgeSpec` has no `url` field (PR 1c's descoping) and `GraphDataEdge` has none
  either (PR 2); nothing to map.

## Constraints

- No Korrel8r (or any other source's) vocabulary in `canvas/src` — this is generic infrastructure.
- The `ItemStatus`→`GraphStatus` switch is TypeScript-only. Canvas's Go SDK (`canvas/sdk/go/canvas.go`)
  keeps its own local `ItemStatus` Go type (`OKStatus`/`InfoStatus`/`WarningStatus`/`ErrorStatus`) —
  no upstream precedent has one plugin's Go SDK import another's generated types across module
  boundaries (`canvas/go.mod` depends on `github.com/perses/spec` only indirectly today), and
  nothing in the master design asks for that. Renaming the Go type for naming symmetry alone is not
  a goal of this PR.
- `GraphData` → `NodeSpec`/`EdgeSpec` is close to a plain field copy (by design, master design
  "Layer 3"): `id`, `label`, `icon`, `status`, `badges`, `tooltip`, `menu`, `url`, `attributes` carry
  straight across; `kind: node.icon ? 'icon' : 'rectangle'` is the one field this PR must invent
  (`GraphDataNode` has no `kind` analog); `position: { x: 0, y: 0 }` and `width`/`height` from
  `nodeDefaultSize` (or its own default) are placeholders `useGraphLayout` immediately overwrites.
- Determinism: `graphDataToGeneratedGraph`'s output, like `buildGraphFromQueries`'s, must be stable
  for the same `GraphData` (no `Math.random()`/`Date.now()` in id or ordering) so the existing
  layouts' own determinism isn't undermined by non-deterministic input.
- `EdgeSpec` requires `source`/`target`/some `id`; `GraphDataEdge.id` is optional — synthesize one
  (e.g. `` `${source}->${target}` ``, disambiguated if the same pair repeats) exactly as the
  prototype's `toTopologyGraph.ts` does today for its own edge ids.

## The design

### Switch Canvas's local types to `@perses-dev/spec`'s

Five TypeScript sites reference the local names (verified by grep): `model.ts` (defines `ItemStatus`,
`GraphBadge`, `GraphMenu`, `GraphMenuItem`, and the two `status?: ItemStatus` fields on `NodeSpec`/`EdgeSpec`'s
supertype), `hooks/useCanvasTheme.ts` (`Record<ItemStatus, string>`), and `utils/badgePlacement.ts`
(`STATUS_GLYPH_PATHS: Partial<Record<ItemStatus, string>>`, a `glyph?: ItemStatus` field). The change
is mechanical: delete the four local type definitions from `model.ts`; import `GraphStatus`, `GraphBadge`,
`GraphMenu`, `GraphMenuItem` directly from `@perses-dev/spec` and rename every use site from `ItemStatus` to
`GraphStatus` (there is no behavioural difference; the literal union and the two interfaces are already
structurally identical between Canvas's copy and the spec's, per the PR 2 plan's "field-identical"
requirement). `NodeSpec.status` and `EdgeSpec`'s equivalent field keep their field name (`status`),
only the referenced type name changes.

### `graphDataToGeneratedGraph`

```ts
function graphDataToGeneratedGraph(data: GraphData, nodeDefaultSize?: number): GeneratedGraph {
  const size = nodeDefaultSize && nodeDefaultSize > 0 ? nodeDefaultSize : DEFAULT_NODE_WIDTH;
  const nodes: NodeSpec[] = data.nodes.map((n) => ({
    id: n.id,
    position: { x: 0, y: 0 },
    width: size,
    height: size,
    kind: n.icon ? 'icon' : 'rectangle',
    label: n.label,
    icon: n.icon,
    status: n.status,
    badges: n.badges,
    tooltip: n.tooltip,
    menu: n.menu,
    url: n.url,
    attributes: n.attributes,
  }));
  const edges: EdgeSpec[] = data.edges.map((e, i) => ({
    id: e.id ?? `${e.source}->${e.target}#${i}`,
    source: e.source,
    target: e.target,
    label: e.label,
    tooltip: e.tooltip,
    attributes: e.attributes,
  }));
  return { nodes, edges, seriesByItemId: new Map(), reverseSeriesByItemId: new Map(), topologyKey: topologyKeyOf(nodes, edges) };
}
```

(`topologyKeyOf` is already exported from `graphGeneration.ts` and reused as-is — it only needs node
and edge ids, which this shape has.)

### Wiring into `CanvasPanel`

```ts
const graphQueryResults = queryResults.filter(
  (r): r is PanelData<GraphData> => r.definition.kind === 'GraphQuery',
);
const generated = useMemo(() => {
  if (graphQueryResults[0]) return graphDataToGeneratedGraph(graphQueryResults[0].data, spec.nodeDefaultSize);
  return generation?.enabled ? buildGraphFromQueries(generation, queryResults, spec.nodeDefaultSize) : undefined;
}, [graphQueryResults, generation, queryResults, spec.nodeDefaultSize]);
```

`effectiveSpec = useGraphLayout(spec, generated, props.contentDimensions)` is unchanged — it already
accepts whatever `generated` is, from whichever source produced it. `PanelSvg` already renders
`sizedSpec.nodes`/`edges` generically; no change needed there either, since `NodeRenderer` dispatches
on `node.kind` (`rectangle`/`icon`/`text`), which this mapping sets per node already.

### Testing

- Unit: `graphDataToGeneratedGraph.test.ts` — id/field mapping, `kind` inference, edge id synthesis
  (including the repeated-pair disambiguation), determinism (same input twice → identical output).
- Integration: a new fixture test (sibling to PR 1b's `CanvasPanel.graph.test.tsx`) that renders
  `CanvasPanel` with a `GraphQuery` definition and mock `GraphData` in `queryResults`, asserting
  nodes render with the right `kind`/icon/badges/status/menu, layout runs (`layout.kind: 'top-down'`
  case), and no threshold legend appears.
- No Playwright/e2e addition — consistent with 1b/1c's decision to defer the e2e canvas dashboard.
- The `ItemStatus`→`GraphStatus` switch needs no new tests: it is a type-only change, verified by
  `npm run type-check -w canvas` and the existing suite staying green (no new failures expected,
  since the union and interfaces are field-identical).

## Left to the builder

- Exact naming of the new mapping function/file.
- `DEFAULT_NODE_WIDTH`-equivalent default size for query-sourced nodes (reuse `graphGeneration.ts`'s
  constant, or define a local one — they should probably be the same value).
- Precedence when both a `GraphQuery` definition and `graphGeneration.enabled: true` are authored on
  the same panel (recommended: `GraphQuery` wins; not expected to occur in practice).
- Whether `graphDataToGeneratedGraph` lives in `utils/graphGeneration.ts` (beside its sibling) or a
  new `utils/graphData.ts` file — a naming/organization call, not a design one.
