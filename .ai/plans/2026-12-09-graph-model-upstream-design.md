# Design: generic graph model, panel, query type, and Korrel8r datasource (upstream)

Date: 2026-12-09
Status: in progress (last synced 2026-12-17). **PR 1a open: perses/shared#497**
(branch `alanconway:perses/link-resolver-0` @ `a2646d1e`; checks passing, 1 approval, awaiting
merge/release). **PR 1b open: perses/plugins#1004** (branch `perses/graph-model-0` @ `946d9f3c`,
rebased 2026-12-17 onto `main`@`928c1a9f` — conflicts resolved: main's #926 URL-scheme docs kept,
`#menuItem.url` aligned to `common.#linkURL` per #926, CUE reformatted; checks re-verified
2026-12-17; `LinkableItem.id` removed
2026-12-11); **icons PR perses/plugins#1005 MERGED** 2026-12-11. PR 1b work is complete
(model, schema, SDK, decorations, tooltips, menu, edge labels, layered layout, docs, checks;
Playwright e2e deferred by decision — 1b never created the e2e canvas dashboard; details retired
with `2026-12-09-pr1b-canvas-graph-model.md`). PR 1c is implemented
(`~/src/perses-plugins` branch `perses/link-resolver-2` @ `733fb681`, rebased 2026-12-17 onto 1b's new tip `946d9f3c`; canvas
suite 358/358, checks clean) — the only remaining work is Task 11 Step 2 (open the PR), blocked on a
*released* PR 1a (published `@perses-dev/plugin-system` with `useLinkResolver`) and on PRs
1b, 2, 3 landing first; the old branch `perses/link-resolver-1` @ `7e672612` is obsolete. PR 2 spec side is **MERGED**:
perses/spec#149 landed 2026-12-17 as `d393898` (rebase merge onto `main`; content identical to our
`5b604330` — verified by empty diff; the local branch `perses/graph-query-0` in `~/src/perses-spec`
is at the merge commit and can be deleted; fork is `alanconway/perses-spec`, remote `alanconway`
points there). **No spec release contains #149 yet** (latest v0.4.0-beta.2, 2026-12-15, predates the
merge). Shared side is implemented
(`~/src/perses-shared` branch `perses/graph-query-0` @ `0d8ee5ec`, verified, not pushed; spec version
bump pending the next spec release after v0.4.0-beta.2) — plan:
`.ai/plans/2026-12-11-pr2-graph-query.md`. PR 3 not started; RFC posted to perses/perses #4814.

## PR status table (synced 2026-12-17)

| Plan | Branch | Repo | PR | Status |
|------|--------|------|----|--------|
| PR 1a — link resolver API | `link-resolver-0` @ `a2646d1e` | shared | [#497](https://github.com/perses/shared/pull/497) | **open** — checks passing, 1 approval |
| PR 1b (icons) | — | plugins | [#1005](https://github.com/perses/plugins/pull/1005) | **merged** 2026-12-11 |
| PR 1b — Canvas graph model | `graph-model-0` @ `946d9f3c` | plugins | [#1004](https://github.com/perses/plugins/pull/1004) | **open** — review required |
| PR 1c — link resolution | `link-resolver-2` @ `733fb681` | plugins | — | **ready**, not opened — blocked on 1a released + 1b/2/3 merged |
| PR 2 — GraphData/GraphQuery (spec) | — | spec | [#149](https://github.com/perses/spec/pull/149) | **merged** 2026-12-17, not yet in a release |
| PR 2 — GraphData/GraphQuery (shared) | `graph-query-0` @ `0d8ee5ec` | shared | — | **ready**, not pushed — blocked on a spec release containing #149 |
| PR 3a — Canvas GraphQuery source | `graphquery-source-0` @ `333bfa29` | plugins | — | **ready**, not opened — blocked on PR 2 release |
| PR 3b — Korrel8r plugins | `korrel8r-0` @ `00a3c46a` | plugins | — | **ready**, not opened — blocked on 3a merged + PR 2 release |
| PR 4 — viewer layout control | — | plugins | — | **not started** — after PR 1b merges (design: Toolbar note below) |

## Branch stacks (for rebasing)

Rebase each branch onto its base's *current* tip, in stack order (deepest first); when a base
merges upstream, rebase its children onto `origin/main` (or the surviving tip) instead:

```
perses/plugins (~/src/perses-plugins)
origin/main
  └─ PR 1b  perses/graph-model-0        @ 946d9f3c   (rebased 2026-12-17)
       ├─ PR 1c  perses/link-resolver-2      @ 733fb681   (rebased 2026-12-17 onto 946d9f3c)
       └─ PR 3a  perses/graphquery-source-0  @ 333bfa29   (rebased 2026-12-17 onto 946d9f3c)
            └─ PR 3b  perses/korrel8r-0          @ 00a3c46a   (rebased 2026-12-17 onto 333bfa29)

perses/spec (~/src/perses-spec)
origin/main  (PR 2(spec) merged as d393898; branch perses/graph-query-0 deletable)

perses/shared (~/src/perses-shared)
origin/main
  ├─ PR 1a        perses/link-resolver-0 @ a2646d1e   (independent, not stacked)
  └─ PR 2(shared) perses/graph-query-0   @ 0d8ee5ec   (needs spec release, not a git stack)
```

Obsolete (do not use): `perses/link-resolver-1` @ `7e672612` (superseded by
`perses/link-resolver-2`), `perses+graph+icons` (superseded by the 2026-12-14 1b rebase onto
`origin/main`, which now includes the merged icons commit `29810387`).

Maintainer feedback (adrianSepiol, [comment 20315631](https://github.com/perses/perses/discussions/4814#discussioncomment-20315631)):
PR 2 needs **perses/spec + perses/shared only** — no perses/perses backend changes, since the
server consumes the Kind enum from the spec (perses/perses#4326) and validates queries
generically. The JsonQuery work is the end-to-end template: [perses/spec#70](https://github.com/perses/spec/pull/70),
[perses/shared#249](https://github.com/perses/shared/pull/249), [perses/plugins#770](https://github.com/perses/plugins/pull/770).

This design **supersedes** `.ai/plans/2026-upstream-alignment.md` (retired 2026-12-11): its
Tasks 1–9 are done and merged to `main`; Tasks 10–11 (dry-run the prototype panel as an upstream
PR) are closed because this repository now stays the prototype of record — the upstream
contribution is the PR sequence below, not a monolithic panel PR.

## Intent

Today the Korrel8r prototype in this repository is one monolithic panel: it owns the Korrel8r
request, the Korrel8r→topology conversion, the ECharts/Dagre renderer, the toolbar, the query menu
and the query editor (`korrel8r/src/plugins/korrel8r-graph-panel/`). Nothing in it is reusable by
another graph source, and nothing in it follows Perses's datasource→query→panel layering.

The goal is **upstream adoption**: Korrel8r correlation graphs should render in stock Perses using
stock, generic machinery. That means four layers:

1. **Graph data model (generic)** — the Canvas panel's existing, implied node/edge model, extended
   with what a rich correlation graph needs: context menus, node decorations (badges, status),
   tooltips, edge labels and tooltips, and a layered layout.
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
  marking (as badges), directed layered layout with a TB/LR toggle, zoom/pan/fit, tooltips.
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

- **No fabricated ids.** An identifier appears in the model only where it is naturally present or structurally required (node `id`, because edges refer to nodes). `LinkableItem` and `GraphMenuItem` have no `id`; `GraphDataEdge.id` is optional. Anything a host needs to recognise an item goes in `attributes`. (Decision 2026-12-11; `LinkableItem.id` removed from perses/shared#497, `MenuItem.id` removed from the spec type and to be removed from Canvas.)

- **Three upstream repositories are involved**:
  - `github.com/perses/spec` — `@perses-dev/spec`: `QueryType` map, data contracts
    (`TimeSeriesData`, `LogData`, `JsonData`, …), `isValidQueryPluginType`.
  - `github.com/perses/shared` — `@perses-dev/plugin-system`: `SupportedPlugins`, per-kind query
    plugin models, and `DataQueriesProvider`, which dispatches on hardcoded kinds
    (`definition.kind === 'TimeSeriesQuery'` …).
  - `github.com/perses/plugins` — the `canvas` and `korrel8r` plugin workspaces.
  (`github.com/perses/perses` is no longer involved: it consumes the Kind enum from spec, perses/perses#4326.)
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

- `NodeSpec` (before this work): `id`, `position`, `width`, `height`, `kind: rectangle|icon|text`, `label`,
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

PR 1 is split into three PRs: **1a** (the `perses/shared` link-resolver extension point), **1b**
(the Canvas model, renderer, menus and layout — everything below except link resolution, plus
Task 9), and **1c** (the Canvas link-resolution wiring, consuming 1a; plan:
`.ai/plans/2026-12-09-pr1c-canvas-link-resolution.md`). The split is mechanical — the link work is
already its own commit (`7fbf06ee`, `itemLinks.ts` and its wiring) — and only 1c depends on 1a.
See "Sequencing" for why 1a + 1c land last.

Extend `model.ts` additively. All fields optional; absent fields render exactly as today.

**1c — link resolution** (consuming PR 1a). Positive link behaviour is tested **vitest only**:
panels wrapped in the real `LinkResolverProvider` with a stub resolver, asserting rendered
`<a href>`, resolver-over-authored-`url` precedence, and `sanitizeUrl` on resolver output. No
resolver scaffolding is added to the e2e dev app — standalone Perses has no host, so Playwright
adds only negative assertions (no provider → no links; authored `url`s still navigate).

```ts
/** An item a host application may be able to turn into a URL. Not graph-specific. */
interface LinkableItem {
  /** What produced the item, e.g. the query plugin kind, so a host can recognise its own data. */
  source?: { pluginKind?: string; datasourceName?: string };
  /** Item role within the panel: 'node' | 'edge' | 'menu-item' | panel-defined. */
  role?: string;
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

The `attributes` fields ship in **1b** as inert placeholders ("never rendered"): PR 2's `GraphData`
needs them, PR 3 populates them, and 1c later hands them to the resolver.

Node decorations, menus and layout (as implemented in `~/src/perses-plugins/canvas/src/model.ts`):

```ts
type GraphStatus = 'ok' | 'info' | 'warning' | 'error';

interface GraphBadge {
  text: string;            // e.g. "17" or "3/17"
  status?: GraphStatus;     // colour; default neutral. Order in the array is the display order.
}

interface NodeSpec {
  // ...existing fields
  badges?: GraphBadge[];
  status?: GraphStatus;     // severity reported by the data; non-ok adds a glyph on the node
  tooltip?: string;        // plain text
  menu?: GraphMenu;             // { title?: string; items: GraphMenuItem[] }
  attributes?: Record<string, unknown>;   // never rendered; handed to the link resolver
}

interface GraphMenuItem {
  label: string;
  badges?: GraphBadge[];
  url?: string;            // opened in a new tab; variables interpolated
  attributes?: Record<string, unknown>;   // passed to the link resolver
}

interface EdgeSpec {
  // ...existing fields
  label?: string;          // static caption, as opposed to the value-interpolated templates
  tooltip?: string;
  attributes?: Record<string, unknown>;
}

type GraphLayoutKind = 'force' | 'top-down' | 'left-right';
interface GraphLayoutSpec { kind: GraphLayoutKind }   // CanvasSpec.layout
```

Deliberately **not** in the model (removed during implementation as presentation or without a
consumer): `emphasis`, `disabled`/`disabledReason`, `GraphBadge.position`, `GraphMenuItem.description`, edge
`status`, and a separate layout `direction` (it is folded into `kind`). Consequences:

- An unavailable item is expressed as a node with no `menu`, no resolvable link, and a `tooltip`
  giving the reason; Canvas renders such a node inert (no pointer cursor, no click).
- "Start"/"goal" emphasis is expressed by the data source as a `badge` (e.g. text `start`/`goal`);
  Canvas has no emphasis concept. If parity review shows a badge is not enough, add one focused
  field in a later PR rather than speculatively now.
- Parallel edges are not separately rendered, and self-edges are not drawn. A source with several
  relations between one pair of nodes merges them into one edge whose `label`/`tooltip` lists them.

Layout:

`layout.kind` selects `force` (Canvas's existing deterministic simulation, still the default for
generated graphs, so existing dashboards are unchanged), or `top-down`/`left-right` (layered, routed
edges, prototype rule 20, via `@dagrejs/dagre`, lazily loaded). Both are deterministic (id-sorted
input). The new dependency is called out in the PR description.

Interaction (full end state, after 1c; until then, items fall back to authored `url`s):

- A node is a link when the resolver returns a URL (1c), else when its authored `url` is set. Otherwise
  left click opens `menu` if non-empty, else does nothing. Right click always opens `menu`. Edges
  follow the same link rules.
- Menu items are links when resolved; items with an authored `url` link
  to it; items with neither render disabled. (Menu entries with `copyText` existed in earlier
  drafts; 1b's final model replaced them with `url`.)
- No callback/event dispatch: `ItemAction`/`executeAction` is authored configuration, not
  data-supplied menu entries, and stays out of scope.

Toolbar: `ZoomControls` gains a layout selector (a menu: *Default / Force / Top down / Left to
right*). It is transient session state (ephemeral, resets on reload, like zoom/pan);
`layout.kind` is the persisted default and the *Default* entry means the author's setting. The
prototype's `localStorage` persistence is dropped. **Descoped from 1b (2026-12-16):** shipped as
**PR 4 — viewer-facing layout control** (renamed from 1d: basics first, improvements last), started only after 1b merges (decision: don't expand the
open, in-review PR). Design: a `useState<GraphLayoutKind | undefined>` in `CanvasPanel` overrides
`spec.layout.kind` via a new optional `useGraphLayout` parameter (`layoutKind = override ??
spec.layout?.kind ?? (generated ? 'force' : undefined)`; the existing cache key already restores
positions when switching back); a layout button in the `ZoomControls` overlay opens the menu;
shown in the read-only panel for both generated and manual graphs (reversible via *Default*);
nothing is written to the dashboard spec.

PR 1b also carries the CUE schema, Go SDK, docs, unit tests, Playwright coverage for the context
menu, and a fixture shaped like a real correlation graph (generic names) exercising badges,
statuses, menus and layered layout together (Task 9). The fixture asserts no resolved links; those
assertions are 1c's (Task 9c).

### Layer 3 — PR 2: `GraphData` and `GraphQuery` (core)

`perses/spec`:

```ts
interface GraphData {
  nodes: GraphDataNode[];
  edges: GraphDataEdge[];
  metadata?: GraphMetadata;   // extends BaseMetadata, open index signature (as JsonMetadata)
}

interface GraphDataNode {
  id: string;
  label?: string;
  icon?: string;            // Canvas icon-registry name; the source maps its own classes to icons
  status?: GraphStatus;
  badges?: GraphBadge[];
  tooltip?: string;
  menu?: GraphMenu;
  url?: string;             // link opened on click when the host resolver does not provide one
  attributes?: Record<string, unknown>;   // not rendered; passed to the link resolver
}

interface GraphDataEdge {
  id?: string;
  source: string;
  target: string;
  label?: string;
  tooltip?: string;
  attributes?: Record<string, unknown>;
}
```

`GraphData` is the logical model: the Canvas model minus everything positional or purely
presentational (`position`, `width`/`height`, label placement, `background*`,
`color*`, `sizeMode`, anchors, `freeEndpoint`, stroke/thickness, `queryIndex` and label templates).
Nodes keep `url` (as menu items do) so a source that can compute a link at graph construction
time — one that needs no host context — can ship it directly; `attributes` + the link resolver
(PR 1a/1c) remain the path for URLs that need embedding context. Canvas's existing precedence
applies: a resolver URL wins over the data-supplied `url`, and both are sanitized. `icon` is
kept so a source can choose its own icon per node (Korrel8r maps each class to one); there is
no separate `category` field. `layout` is panel config, not data. Neither nodes nor edges
carry a `value`; edges also carry no `url`, `status` or `bidirectional` until a source needs
them (edge linking was descoped in 1c). `GraphBadge`, `GraphMenuItem` and `GraphStatus` move to `perses/spec`
with the data type and Canvas imports them.

plus `QueryType.GraphQuery: GraphData` and `isValidQueryPluginType`.

`perses/shared`: `GraphQueryPlugin` model + `SupportedPlugins.GraphQuery`, the `GraphQuery` branch
in `DataQueriesProvider`, and `useDataQueries('GraphQuery')`.

Then back in `perses/plugins`: Canvas declares
`supportedQueryTypes: ['TimeSeriesQuery', 'GraphQuery']` and gains a third graph source alongside
Manual and Generated — `GraphData` maps straight onto the internal node/edge model from PR 1 and is
positioned by the configured layout.  Threshold colour/size does not apply to `GraphData` sources;
items are coloured by `status` and decorated by badges.

The PR 1 model and `GraphData` are deliberately near-identical, minus the geometry/presentation
fields and Canvas-only query bindings listed above. No field exists only on the `GraphData` side,
so the `GraphData` → `NodeSpec`/`EdgeSpec` mapping is a plain copy plus layout. That mapping is the
one piece PR 1 must get right for PR 2 to be cheap. A numeric `value` driving thresholds is
deliberately absent until a source needs it; it can be added later as an optional field.

### Layer 4 — PR 3: Korrel8r plugins (`perses/plugins`)

A `korrel8r` workspace, ported from this repository's prototype:

- `Korrel8rDatasource` — unchanged in substance from
  `korrel8r/src/plugins/korrel8r-datasource/` (HTTP client, proxy support, timeout, error classes).
- `Korrel8rGraphQuery` — a `GraphQuery` plugin whose spec is today's panel spec minus the panel
  concerns: `startQuery`, `mode: neighbors|goals`, `goals`, `depth`, `limit`, `datasource`. It
  issues the request for the dashboard time range and returns `GraphData`.
- The Korrel8r→`GraphData` conversion, replacing `toTopologyGraph.ts`: class → `id`, `kind: 'icon'` and an `icon` chosen per class,
  class name → `label` (rule 17), node count → a count badge, per-query severity
  statuses → badges and `status` (rule 19), start/goal → a `start`/`goal` badge (rule 16), unavailable
  classes → no menu plus a `tooltip` with the reason, node queries → `menu`
  entries with `copyText` and host actions (rules 25–26), rule names, merged into one edge per class pair → edge `label` and `tooltip` (rule 27).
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
perses/perses#4814) so maintainers can object cheaply; PR 1b starts in parallel rather than waiting
on it.

| PR | Repo(s) | Content | Depends on |
|----|---------|---------|------------|
| 1b | `perses/plugins` | Canvas model + renderer + layered layout + schema/SDK/docs/tests (incl. Task 9); inert `attributes` fields, no resolver wiring | — |
| 2 | `perses/spec`, `perses/shared` | `GraphData`, `GraphQuery`, `GraphQueryPlugin`, `DataQueriesProvider` branch (JsonQuery-style); no backend changes — perses/perses consumes the kind from spec (perses/perses#4326) | 1b merged (shape proven); template: spec#70 + shared#249 |
| 3a | `perses/plugins` | Canvas `GraphQuery` source: `supportedQueryTypes` + `GraphData`→`NodeSpec`/`EdgeSpec` mapping; no Korrel8r vocabulary | 2 released |
| 3b | `perses/plugins` | Korrel8r datasource + query plugin | 3a merged; 2 released |
| 1a | `perses/shared` | `LinkableItem`, `LinkResolver`, `LinkResolverProvider`, `useLinkResolver` | — (open anytime; cross-linked from PR 3) |
| 1c | `perses/plugins` | Canvas link resolution: `itemLinks.ts` + wiring, sanitizer/precedence tests, Task 9c fixture/link tests and docs update; e2e additions negative-only | 1a released |
| 4 | `perses/plugins` | Viewer-facing layout control: menu in the `ZoomControls` overlay overriding `layout.kind` at runtime (see Toolbar note above) | 1b merged |

Link resolution (1a + 1c) is deliberately **last**: nothing submits, renders or tests differently
without it — items simply are not clickable yet, authored `url`s keep working — so PRs 2 and 3
(and the data-source-to-rendered-graph E2E test) do not wait on it. 1c needs 1a **released**
(a published `@perses-dev/plugin-system` version), not just merged. The cost is reviewer optics:
PR 3b ships `attributes` nothing consumes until 1c, so PR 3b cross-links 1a/1c and the RFC still
discusses the resolver early even though its code lands last.

Progress (synced 2026-12-17): RFC posted (discussion 4814, [comment 20271404](https://github.com/perses/perses/discussions/4814#discussioncomment-20271404),
updated per maintainer feedback). PR 1a is open (perses/shared#497, 1 approval). PRs 1b/1c are
implemented in `~/src/perses-plugins`: 1b is open (perses/plugins#1004); its local branch
`perses/graph-model-0` was rebased 2026-12-14 onto `origin/main` (which now has the icons PR,
perses/plugins#1005, merged) — commit is now `22808fa2` (was the squashed `e0f64704`) — and again
2026-12-17 onto `main`@`928c1a9f` → `946d9f3c` (conflicts: CUE fmt alignment, main's #926 URL docs;
`#menuItem.url` aligned to `common.#linkURL`); 1c/3a/3b still sit on the pre-rebase tip `22808fa2`
and need rebasing onto `946d9f3c` — done 2026-12-17: 1c → `733fb681`, 3a → `333bfa29`, 3b →
`00a3c46a` (on 3a), all rebased cleanly and re-verified (1c canvas 361/361; 3a canvas 342/342;
3b canvas 342/342 + korrel8r 160 pass/3 skip; lint/type-check/CUE format clean; local-only, not
pushed — PRs not yet opened). The local demo branch `local/korrel8r-demo` was rebuilt 2026-12-17
from the new stack: `00a3c46a` + merge of `perses/link-resolver-2` `733fb681` + cherry-pick of the
start-badge commit (`9ccae838`); the rename and k8s-icons commits were already folded into the
stack; verified canvas 367/367, korrel8r 160 pass/3 skip (1c: Task 11
`.ai/plans/2026-12-09-pr1c-canvas-link-resolution.md`). PR 2 spec side is **merged**
(perses/spec#149, merged 2026-12-17 as `d393898`; content = our `5b604330`; not yet in a release —
latest v0.4.0-beta.2 predates it); shared side:
`~/src/perses-shared` `perses/graph-query-0` @ `0d8ee5ec`, verified, not pushed — spec bump
pending the next spec release). PR 3 was split into PR 3a (Canvas `GraphQuery` source) and PR 3b (Korrel8r
plugins) after a builder check found the Canvas-side mapping was unscoped work, not a one-line
change; both are designed (`.ai/plans/2026-12-14-pr3a-canvas-graphquery-source-design.md`,
`.ai/plans/2026-12-14-pr3b-korrel8r-plugins-design.md`), awaiting approval, not yet built.

1a is deliberately small and independent: a host extension point that any panel can use, with no
graph vocabulary in it. PR 2 is two coordinated pull requests (spec → shared) modelled on the
JsonQuery pair (perses/spec#70, perses/shared#249); they are one logical change and should be
opened together and cross-linked. `perses/perses` needs nothing (omnibus note: it consumes the
Kind enum from spec since perses/perses#4326).

Work happens in clones: `~/src/perses-shared` (PRs 1a, 2-shared), `~/src/perses-plugins` (PRs 1b,
1c, 3), plus a clone of `perses/spec` (PR 2). This repository is not modified.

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
  fork. Mitigation: 1a is tiny, panel-agnostic, and framed as an embedding API; since 1a + 1c now
  land last, sound it out in the RFC early (before PR 3 merges, so the `attributes` contract is
  already defended), and if it is rejected the rebase cost is confined to 1c.

## Left to the builder

- Dagre tuning (`nodesep`, `ranksep`) versus the prototype's `topologyLayout.ts` values.
- Context-menu keyboard accessibility, which the prototype never finished (README TODO 6).
- The `LinkableItem.role` values and whether `source` carries plugin kind, datasource name, or both.
- Whether `tooltip` stays a plain string; extend only if parity demands it.
- Icon names the Korrel8r plugin uses per class (the mapping lives in the plugin, not Canvas).
- Which query-editor components move verbatim, and test layout, per workspace conventions.
