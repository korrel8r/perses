# Design: generic graph model, panel, query type, and Korrel8r datasource (upstream)

Date: 2026-12-09
Status: draft, awaiting approval

## Intent

Today the Korrel8r prototype in this repository is one monolithic panel: it owns the Korrel8r
request, the Korrel8r→topology conversion, the ECharts/Dagre renderer, the toolbar, the query menu
and the query editor (`korrel8r/src/plugins/korrel8r-graph-panel/`). Nothing in it is reusable by
another graph source, and nothing in it follows Perses's datasource→query→panel layering.

The goal is **upstream adoption**: Korrel8r correlation graphs should render in stock Perses using
stock, generic machinery. That means four layers:

1. **Graph data model (generic)** — the Canvas panel's existing, implied node/edge model, extended
   with what a rich correlation graph needs: context menus, node decorations (badges, status,
   emphasis), tooltips, disabled items, edge labels, and a layered layout.
2. **Panel** — the existing `canvas` panel, extended to render that model.
3. **Graph query type (generic)** — `GraphData` as a Perses query data type and `GraphQuery` as a
   query plugin type, so any datasource can feed a graph panel.
4. **Korrel8r datasource** — Korrel8r REST → `GraphData`, plus a Korrel8r `GraphQuery` plugin with
   its own query editor.

A fifth, smaller piece falls out of the above: **link resolution**. Graph items must be able to
navigate, but the URLs are embedder-specific (a console URL is only valid in that console), so the
embedding application injects a resolver and Perses renders whatever it returns.

This repository keeps the current prototype unchanged as the reference implementation. All work
happens in clones of the upstream repositories.

## Why now

The prototype proves the UX works but it cannot be contributed as-is: a bespoke panel that fetches
its own data (`decisions/0001-panel-managed-graph-requests.md`) is a dead end upstream. Splitting it
into generic plus Korrel8r-specific layers is what makes the contribution reviewable, and makes the
graph panel useful to Perses users who have no Korrel8r.

## Goals

- A graph model that is a natural extension of Canvas's current model, usable by any data source.
- Canvas renders it with no Korrel8r vocabulary anywhere in the generic layers.
- A `GraphQuery`/`GraphData` contract in Perses core that a Korrel8r datasource can implement, and
  that other sources (service maps, dependency graphs, Kubernetes topologies) could implement too.
- Feature parity with the prototype: icons, counts, status chips, per-node query menu, start/goal
  emphasis, directed layered layout with a TB/LR toggle, zoom/pan/fit, tooltips.
- Navigation from graph items via an embedder-supplied link resolver, rendered as real links.
- Each upstream PR is independently justifiable and independently mergeable.

## Non-goals

- Re-implementing the ECharts renderer. Canvas is SVG/React; the prototype's ECharts adapter
  (`decisions/0003`) does not move upstream.
- A new panel plugin. Canvas is extended; no `GraphPanel` plugin is created.
- Changing this repository's code. It stays as the prototype of record.
- Editing the Korrel8r server, or navigation behaviour in embedding applications
  (`decisions/0004-embedder-callbacks.md` stays a Korrel8r/embedder concern).
- Dashboard-authored (manual) graphs gaining data-driven node identity. Manual mode is untouched.
- Any fallback link mechanism (URL templates in the spec, variable interpolation of embedder URLs).
  Without a resolver there is simply no navigation.
- Navigation when Perses runs standalone. The consumer is the OpenShift console, which embeds
  `@perses-dev/dashboards` React components; a standalone Perses server shows the graph without
  links.

## Anti-goals

Things that would make this a failure even if it shipped:

- Korrel8r concepts (class, domain, rule, goal, neighbour) leaking into `perses/spec`,
  `perses/shared`, or the `canvas` plugin — under those names or in disguise.
- A `GraphData` shape frozen in `perses/spec` before a real source has rendered through it.
- Breaking existing Canvas dashboards: every new model field is optional and additive.
- A fork of Canvas's rendering path for "graph mode" that duplicates nodes/edges/zoom/thresholds.

## Constraints

- **Four upstream repositories are involved**, not two:
  - `github.com/perses/spec` — `@perses-dev/spec`: `QueryType` map, data contracts
    (`TimeSeriesData`, `LogData`, `JsonData`, …), `isValidQueryPluginType`.
  - `github.com/perses/shared` — `@perses-dev/plugin-system`: `SupportedPlugins`, per-kind query
    plugin models, and `DataQueriesProvider`, which dispatches on hardcoded kinds
    (`definition.kind === 'TimeSeriesQuery'` …).
  - `github.com/perses/perses` — Go `plugin.Kind` enum (`KindTimeSeriesQuery`, …), `Kind.IsQuery()`
    and generated CUE. The server rejects an unknown plugin kind without this.
  - `github.com/perses/plugins` — the `canvas` and `korrel8r` plugin workspaces.
- Conventions: `perses/plugins` `AGENTS.md` and `STYLEGUIDE.md`; a plugin change must land across
  runtime, editor, CUE schema, Go SDK, docs and tests together; Apache headers; no new lint
  warnings; no version bumps.
- Canvas's current public surface must keep working: `CanvasSpec` (`nodes`, `edges`, `backgrounds`,
  `thresholds`, `graphGeneration`, …), its CUE schema, and its Go SDK are all persisted contracts.
- The link resolver is a new host extension point in `perses/shared`. Canvas cannot compute hrefs
  itself and must not learn any source-specific URL scheme.
- Layout determinism is an existing Canvas promise: the same topology must settle to the same
  positions across refreshes (`utils/graphLayout.ts`). Any new layout keeps that promise.

## Approaches considered

**A. Contract-first.** Land `GraphData` + `GraphQuery` in spec/shared/perses, then the renderer and
Korrel8r in plugins. Cleanest narrative, but it asks four maintainer groups to accept a new data
type with no shipped consumer, and forces an ordered release train. Highest risk of stalling.

**B. Renderer-first (chosen).** Extend Canvas's model and renderer in `perses/plugins` first, with
the generic features justified on Canvas's own terms; then promote the proven model into
`perses/spec`/`perses/shared`/`perses/perses` as `GraphData`/`GraphQuery`; then add the Korrel8r
datasource and query plugin. The model is validated by real rendering before it becomes public API
in `perses/spec`, which is the hardest place to change later. Cost: Korrel8r stays on its prototype
data path longer, and Canvas's spec may churn once between PR 1 and PR 2.

**C. No new query type.** Reuse the existing `JsonQuery` (`JsonData = { data: unknown }`): Korrel8r
ships a `JsonQuery` plugin and Canvas gains a "graph from JSON" mode. No core changes, fastest to
ship — but the contract is unchecked `unknown` and the Korrel8r→graph conversion ends up back in
the panel, which is the layering problem we are trying to remove. Fallback only, if upstream
rejects a new data type.

**Chosen: B**, because upstream adoption is the goal and `perses/spec` is the costliest contract to
get wrong.

## Current state (what the work builds on)

Canvas's **implied graph model** (`canvas/src/model.ts`):

- `NodeSpec`: `id`, `position`, `width`, `height`, `kind: rectangle|icon|text`, `label`,
  `labelPosition`, `labelPadding`, `icon`, `url`, `background`, `backgroundImage`, `queryIndex`,
  `colorMode: threshold|fixed`, `color`, `sizeMode: fixed|threshold`.
- `EdgeSpec`: `id`, `name`, `source`, `target`, `sourceAnchor`/`targetAnchor`, `freeEndpoint`,
  `bidirectional`, `thicknessMode`, `strokeWidth`, source/target `queryIndex` and label templates.
- `CanvasSpec`: those, plus `backgrounds`, `thresholds`/`edgeThresholds`, `format`, `legend`,
  `nodeThresholdSizes`, `nodeDefaultSize`, `edgeThresholdWidths`, `querySettings`,
  `graphGeneration`.
- Modes: **Manual** (authored nodes/edges) and **Generated** (`graphGeneration`: nodes and edges
  inferred from time-series labels by `utils/graphGeneration.ts`, positioned by the deterministic
  force layout in `utils/graphLayout.ts`).
- Rendering: `components/panel/CanvasPanel.tsx` → `PanelNodeLayer` / `PanelEdgeLayer` →
  `NodeRenderer` (`RectangleNode` / `IconNode` / `TextNode`), SVG, with `ZoomContext`/`useZoom`
  (pan, zoom, fit), `ThresholdLegend`, and `Canvas.tsx` declaring
  `supportedQueryTypes: ['TimeSeriesQuery']`.
- Interaction: a node's optional `url` opens in a new tab (`sanitizeUrl` + variable interpolation).
  There is no tooltip, no context menu, no badge, no per-item status.

The **prototype's** renderer-neutral model (`toTopologyGraph.ts`) is what must be expressible
generically: nodes with `label`, `count`, a list of `queries` (each with `count` and severity-typed
`statuses`), `isStart`/`isGoal`, `unavailableReason`; edges with `ruleNames`. Behaviour is specified
in `.ai/spec/what/graph-panel.md` rules 15–28 — that file is the acceptance checklist for parity.

## The design

### Layer 1+2 — PR 1: Canvas graph model and renderer (`perses/plugins`)

Extend `model.ts` additively. All fields optional; absent fields render exactly as today.

Node decorations:

Link resolution (its own small `perses/shared` PR, landed first — see Sequencing):

```ts
/** An item a host application may be able to turn into a URL. Not graph-specific. */
interface LinkableItem {
  /** What produced the item, e.g. the query plugin kind, so a host can recognise its own data. */
  source?: { pluginKind?: string; datasourceName?: string };
  /** Item role within the panel: 'node' | 'edge' | 'menu-item' | panel-defined. */
  role?: string;
  id: string;
  label?: string;
  /** Source-specific payload carried through from the data (e.g. a Korrel8r query string). */
  attributes?: Record<string, unknown>;
}

type LinkResolver = (item: LinkableItem) => string | undefined;
```

Exposed as `LinkResolverProvider` + `useLinkResolver()` in `@perses-dev/plugin-system`. Resolution
is synchronous and pure, so items render as real `<a href>` (hover preview, middle-click,
open-in-new-tab). Canvas resolves nodes, edges and menu items through it. When no provider is
mounted, or the resolver returns `undefined`, the item is simply not a link: no href, no pointer
cursor, no click navigation. Returned URLs are sanitized exactly like `NodeSpec.url` is today.

```ts
type ItemStatus = 'ok' | 'info' | 'warning' | 'error';

interface Badge {
  text: string;            // e.g. "17" or "3/17"
  status?: ItemStatus;     // colour; default neutral
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}

interface NodeSpec {
  // ...existing fields
  badges?: Badge[];
  status?: ItemStatus;     // node-level emphasis colour (border/halo)
  emphasis?: 'primary' | 'secondary';   // "this is where you started / what you asked for"
  tooltip?: string;        // plain text or a small structured block (see open calls)
  disabled?: boolean;
  disabledReason?: string; // shown in the tooltip; suppresses click and menu
  menu?: MenuItem[];
}

interface MenuItem {
  id: string;
  label: string;
  description?: string;
  badges?: Badge[];
  copyText?: string;       // canvas handles clipboard, with success/failure feedback
  attributes?: Record<string, unknown>;   // passed to the link resolver
}
```

Edges gain `label?: string`, `status?: ItemStatus`, `tooltip?: string`, and parallel edges between
the same pair must render distinguishably (the prototype's rule links are a multigraph).

Layout:

```ts
interface GraphLayoutSpec {
  kind: 'force' | 'layered';     // default 'force' (today's behaviour)
  direction?: 'TB' | 'LR';       // layered only, default 'TB'
}
```

Both layouts ship and are selectable; neither replaces the other. `force` is Canvas's existing
deterministic force simulation (`utils/graphLayout.ts`) and stays the default, so current
behaviour and existing dashboards are unchanged. `layered` is a layered directed layout with
routed edges (prototype rule 20), implemented with `@dagrejs/dagre` as the prototype does:
correlation graphs are directed and only readable when layered, and re-implementing dagre is not
worth it. Determinism (id-sorted input) applies to both. The new dependency is called out in the
PR description, and the layered layout is loaded lazily so dashboards that never select it do not
pay for it.

Interaction contract — three kinds of click target, all additive to today's `url` behaviour:

- A node is a link when its authored `url` is set (today's behaviour) or the resolver returns a URL
  for it; otherwise left click opens `menu` if non-empty, else does nothing.
- Right click on a node opens `menu`.
- Edges follow the same rules.
- Menu items render as links when the resolver resolves them; `copyText` items copy to the
  clipboard inside Canvas, with success/failure feedback. An item that resolves to nothing and has
  no `copyText` renders disabled.
- There is no callback/event dispatch path. `ItemAction`/`executeAction`
  (`plugin-system/runtime/item-actions`) stays out of scope: it is authored dashboard
  configuration, not data-supplied menu entries.

Toolbar: the existing `ZoomControls` gains a layout-direction toggle when `kind: 'layered'`. The
prototype's `localStorage` persistence of direction is **dropped**: direction is spec state, and
per-browser hidden state is not a Perses convention.

Also in PR 1: CUE schema (`canvas/schemas/`), Go SDK builders (`canvas/sdk/`), docs
(`docs/canvas/`), unit tests for every new renderer path, and Playwright coverage for the context
menu. A test fixture shaped like a real correlation graph (derived from `testdata/` here, with
Korrel8r names replaced by generic ones) exercises badges, statuses, menus and layered layout
together, so PR 1 demonstrably supports the eventual consumer without naming it.

### Layer 3 — PR 2: `GraphData` and `GraphQuery` (core)

`perses/spec`:

```ts
interface GraphData {
  nodes: GraphDataNode[];
  edges: GraphDataEdge[];
  metadata?: BaseMetadata;
}

interface GraphDataNode {
  id: string;
  label?: string;
  category?: string;        // drives icon/colour by class of thing
  icon?: string;
  value?: number;           // drives threshold colour/size, like a series' last value
  status?: ItemStatus;
  badges?: Badge[];
  tooltip?: string;
  menu?: MenuItem[];
  emphasis?: 'primary' | 'secondary';
  disabled?: boolean;
  disabledReason?: string;
  attributes?: Record<string, unknown>;   // not rendered; passed to the link resolver
}

interface GraphDataEdge {
  id?: string;
  source: string;
  target: string;
  label?: string;
  value?: number;
  status?: ItemStatus;
  tooltip?: string;
  bidirectional?: boolean;
  attributes?: Record<string, unknown>;
}
```

plus `QueryType.GraphQuery: GraphData` and `isValidQueryPluginType`.

`perses/shared`: `GraphQueryPlugin` model + `SupportedPlugins.GraphQuery`, the `GraphQuery` branch
in `DataQueriesProvider`, and `useDataQueries('GraphQuery')`.

`perses/perses`: `KindGraphQuery` in `pkg/model/api/v1/plugin`, included in `Kind.IsQuery()`, with
regenerated CUE.

Then back in `perses/plugins`: Canvas declares
`supportedQueryTypes: ['TimeSeriesQuery', 'GraphQuery']` and gains a third graph source alongside
Manual and Generated — `GraphData` maps straight onto the internal node/edge model from PR 1 and is
positioned by the configured layout. `value` flows into the existing threshold colour/size
pipeline, so graphs get Canvas's legend and thresholds for free.

The PR 1 model and the `GraphData` shape are deliberately near-identical, minus the layout/geometry
fields that are presentation (position, size, anchors) and the Canvas-only query bindings
(`queryIndex`, templates). That mapping is the one piece PR 1 must get right for PR 2 to be cheap.

### Layer 4 — PR 3: Korrel8r plugins (`perses/plugins`)

A `korrel8r` workspace, ported from this repository's prototype:

- `Korrel8rDatasource` — unchanged in substance from
  `korrel8r/src/plugins/korrel8r-datasource/` (HTTP client, proxy support, timeout, error classes).
- `Korrel8rGraphQuery` — a `GraphQuery` plugin whose spec is today's panel spec minus the panel
  concerns: `startQuery`, `mode: neighbors|goals`, `goals`, `depth`, `limit`, `datasource`. It
  issues the request for the dashboard time range and returns `GraphData`.
- The Korrel8r→`GraphData` conversion, replacing `toTopologyGraph.ts`: class → `id` and `category`,
  class name → `label` (rule 17), node count → `value` and a count badge, per-query severity
  statuses → badges and `status` (rule 19), start/goal → `emphasis` (rule 16), node queries → `menu`
  entries with `copyText` and host actions (rules 25–26), rule names → edge `label` (rule 27).
- Every node, edge and menu entry carries its Korrel8r query (and class) in `attributes`, which is
  what the OpenShift console's resolver consumes to produce console URLs. The console-side resolver
  and its `LinkResolverProvider` wiring are the console's work, not part of these PRs.
- The Korrel8r query editor (start-query autocompletion, goals chip input, depth/limit fields) moves
  to the query plugin's editor — the same components, re-parented from the panel's Query tab.
- Korrel8r CUE schemas, Go SDK, docs and tests, carried over and re-pointed.

Dashboards then say: Canvas panel + Korrel8r `GraphQuery` + Korrel8r datasource. Error states that
the prototype renders itself (`graphError.ts`, `ErrorNotice`) become ordinary query errors that
Perses displays; the advice text survives as error messages.

## Sequencing and repository split

An RFC describing the whole four-layer plan is posted first (a new issue, or an extension of
perses/perses#4814) so maintainers can object cheaply; PR 1a starts in parallel rather than waiting
on it.

| PR | Repo(s) | Content | Depends on |
|----|---------|---------|------------|
| 1a | `perses/shared` | `LinkableItem`, `LinkResolver`, `LinkResolverProvider`, `useLinkResolver` | — |
| 1b | `perses/plugins` | Canvas model + renderer + layered layout + link resolution + schema/SDK/docs/tests | 1a released |
| 2 | `perses/spec`, `perses/shared`, `perses/perses` | `GraphData`, `GraphQuery`, Go kind, CUE | 1b merged (shape proven) |
| 3 | `perses/plugins` | Canvas `GraphQuery` source; Korrel8r datasource + query plugin | 2 released |

1a is deliberately small and independent: a host extension point that any panel can use, with no
graph vocabulary in it. PR 2 is three coordinated pull requests against three repositories, in the
order spec → shared → perses; they are one logical change and should be opened together and
cross-linked.

Work happens in clones: `~/src/perses-plugins` (PR 1, PR 3), plus fresh clones of `perses/spec`,
`perses/shared` and `~/src/perses` (PR 2). This repository is not modified.

## Risks

- **Maintainers prefer a separate graph/topology panel to a loaded Canvas.** Mitigation: PR 1 is
  framed as Canvas features (tooltips, badges, context menus, hierarchical layout) that free-form
  diagrams want anyway. If they insist on a separate panel, the model and renderer components from
  PR 1 are reusable and only the plugin wrapper changes.
- **`GraphData` is rejected as a core data type.** Fallback is approach C (`JsonQuery`), with the
  conversion in a Korrel8r-shipped transform rather than the panel.
- **Model churn between PR 1 and PR 2.** Mitigation: design the PR 1 fields as the `GraphData`
  fields from the start; the fixture test in PR 1 is written as if it were query data.
- **Dagre as a new Canvas dependency.** Required for readable directed graphs; mitigated by
  keeping `force` the default and lazy-loading the layered layout. If maintainers refuse the
  dependency, the fallback is a self-contained layered layout in Canvas (more code, same model).
- **The link resolver extension point is rejected** as "embedding is not a supported use case".
  That would leave graph items unnavigable upstream and push navigation back into a console-only
  fork. Mitigation: 1a is tiny, panel-agnostic, and framed as an embedding API; sound it out in the
  RFC before PR 1b depends on it.

## Left to the builder

- Dagre tuning (`nodesep`, `ranksep`, edge routing) and how closely to match the prototype's
  `topologyLayout.ts` values.
- The exact context-menu component (Perses/MUI menu primitives from `@perses-dev/components`) and
  its keyboard accessibility, which the prototype never finished (README TODO 6).
- The exact `LinkableItem.role` values Canvas passes, and whether `source` carries the query plugin
  kind, the datasource name, or both.
- Whether `tooltip` is a plain string or a small structured list; start with a string and extend
  only if parity demands it.
- Badge placement/sizing details, icon registry integration (`canvas/src/utils/icons.ts`) and how a
  `category` maps to an icon.
- Test layout and naming, per workspace conventions.
- The shape of the Korrel8r query editor's migration (which components move verbatim).
