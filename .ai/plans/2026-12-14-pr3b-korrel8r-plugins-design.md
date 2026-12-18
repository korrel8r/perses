# PR 3b: Korrel8r plugins (`perses/plugins`, new `korrel8r` workspace) — Design

Date: 2026-12-14. Status: design, not yet approved.

**Master design:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` ("Layer 4 — PR 3: Korrel8r
plugins"). This document is PR 3b's own design, worked out in detail; the executable plan comes next
(`superpowers:writing-plans`) once this is approved.

**Split from PR 3, depends on PR 3a:** the original PR 3 design treated Canvas's consumption of
`GraphData` as free. A builder check found real, untested Canvas work behind that assumption, so it
is its own PR: `.ai/plans/2026-12-14-pr3a-canvas-graphquery-source-design.md` (generic, no Korrel8r
vocabulary — adds `supportedQueryTypes: ['TimeSeriesQuery', 'GraphQuery']` to Canvas and a
`GraphData` → `NodeSpec`/`EdgeSpec` mapping that reuses the existing `useGraphLayout`). PR 3b (this
document) is the Korrel8r-specific half: the datasource and query plugins that produce `GraphData`
for 3a's Canvas to render. Both PRs live in `perses/plugins`; 3a merges first.

**Depends on:** PR 3a (Canvas must be able to render a `GraphQuery` result before this PR's plugin
has anything to attach to), and PR 2 (`GraphData`/`GraphQuery` in `perses/spec` + `perses/shared`)
being released, before PR 3b can bump its real dependency and open. Neither blocks *building and
testing* this PR now: development happens in `~/src/perses-plugins`, against local tarballs of the
PR 2 branches (`~/src/perses-spec` `main` @ `d393898` — perses/spec#149 merged 2026-12-17, `~/src/perses-shared`
`perses/graph-query-0` @ `0d8ee5ec`) and the rebased PR 1b/3a branch (`perses/graph-model-0` @
`946d9f3c` after the 2026-12-17 rebase onto `main`; 3a/3b still on the pre-rebase tip and need
rebasing) — the same technique already used to verify PR 2's shared side.
`getGraphData` can also be exercised against the live snoflake cluster through the `mcp__korrel8r`
tool, so the conversion logic is validated against a real server, not only fixtures, before any
upstream PR merges.

**This repository is not modified** (per the master design): all work happens in the clone.

## Intent

Today's prototype (`korrel8r/src/plugins/korrel8r-graph-panel/`, `korrel8r/src/plugins/korrel8r-datasource/`)
is a monolithic panel: it fetches from Korrel8r itself, converts the response to a renderer-neutral
topology, and draws it with ECharts. PR 3b is the last upstream layer: it deletes the fetch-and-convert
logic from the panel shape entirely and replaces it with a `Korrel8rDatasource` + `Korrel8rGraphQuery`
pair that PR 3a's Canvas can drive. This is the payoff of PRs 1, 2 and 3a: Korrel8r correlation
graphs render in stock Perses using stock machinery.

## Why now

PR 2 (`GraphData`/`GraphQuery`) and PR 1b (Canvas's graph rendering) are both implemented and
verified, even though neither has merged upstream yet. Building PR 3b against local tarballs now —
rather than waiting for releases — means the whole four-layer design is proven end-to-end before any
of it is public, and any shape mismatch between `GraphData` and what Korrel8r actually needs to emit
surfaces while PR 2 can still be revised cheaply.

## Goals

- `Korrel8rDatasource` and `Korrel8rGraphQuery` plugins in a new `korrel8r` workspace in
  `perses/plugins`, structured like `json/` (plugins#770): one workspace, two plugins, CUE schema +
  Go SDK + docs + tests for each.
- `getGraphData` reproduces every rendering rule in `.ai/spec/what/graph-panel.md` (15–27) that is
  still meaningful once menu-entry actions and `unavailableReason` are dropped (see Non-goals).
- The query editor (start-query autocompletion, goals chip input, depth/limit fields — rules 29–32)
  moves to `Korrel8rGraphQuery`'s editor, functionally unchanged.
- Datasource selection follows the upstream convention (`DatasourceSelectValue` +
  `datasourceStore.getDatasourceClient`, as `tempo-trace-query` does) instead of the prototype's
  free-text `datasourceName` field — this closes README TODO 4 as a side effect.
- Full test coverage: unit tests for `getGraphData`'s conversion (ported from
  `toTopologyGraph.test.ts`, `nodeIcon.test.ts`, `graphError.test.ts`), and a one-off live check of
  `getGraphData` against snoflake through `mcp__korrel8r` during development (not a CI test — no
  network in CI).

## Non-goals

- **Copy-to-clipboard on query menu entries.** Decided 2026-12-14: dropped entirely. A menu entry's
  only behaviour is following its `url` (authored or host-resolved); `GraphMenuItem` has no callback slot
  and none is added.
- **`unavailableReason`.** Confirmed unused in this repository today — `toTopologyGraph.ts` never
  sets it. Nothing to port; the field simply does not exist in `GraphData`.
- **Structured error notices** (title / message / advice as separate fields, rule 11–14's
  `GraphErrorNotice`). Perses's generic query-error display (`ErrorAlert`) renders only
  `Error.message`. `getGraphData` folds title+message+advice into one string; see "Error mapping"
  below. This is a real fidelity loss, accepted because there is no structured alternative in the
  generic query-error path.
- **Editing this repository.** The prototype stays as the reference implementation (master design).
- **Re-opening PR 1 or PR 2 decisions.** `GraphData`'s shape is taken as given; if it proves wrong
  during this build, that is a finding for PR 2, not a reason to extend `GraphData` unilaterally.
- **A CI-run live integration test.** `Korrel8rDatasource.integration.test.ts` exists today against a
  real cluster; whether/how it is preserved in the new workspace (likely still opt-in, not part of
  the default `npm test`) is left to the builder, matching today's convention.

## Constraints

- Conventions: `perses/plugins` `AGENTS.md`/`STYLEGUIDE.md`; a plugin change lands across runtime,
  editor, CUE schema, Go SDK, docs and tests together; Apache headers; DCO sign-off; no version
  bumps beyond the `@perses-dev/spec`/`@perses-dev/plugin-system` bump this PR needs once released.
- No regression in `Korrel8rDatasource`'s existing behaviour: proxy support, per-request timeout
  (`DEFAULT_REQUEST_TIMEOUT_SECONDS`), typed errors (`Korrel8rHTTPError`, `Korrel8rResponseError`),
  response validation (`isGraph`), the 503 "Application is not available" special case.
- `getGraphData` must not depend on Perses, ECharts, or PatternFly beyond what the datasource client
  and `GraphData` types already require — same spirit as the prototype's renderer-neutral model,
  now expressed as "produces `GraphData`, nothing more."
- Node/edge ids and ordering: preserve server ordering in the conversion (rule 15); Canvas's layout
  sorts by id before laying out, so the conversion does not need to sort itself.
- Attributes carry the Korrel8r query and class for the host's link resolver, exactly as the master
  design states; this PR does not implement a resolver (that's PR 1a/1c, already separate).

## Approaches

Confirmed 2026-12-14: **one `korrel8r` workspace with two plugins**, following `json/` (plugins#770)
exactly. Rejected:

- **Two workspaces** (today's `korrel8r-datasource` / `korrel8r-graph-panel`-as-query split) — no
  upstream precedent does this; only duplicates `package.json`/CUE/build boilerplate.
- **No dedicated datasource, reuse `JsonQuery`'s generic HTTP fetch** — loses typed proxy support,
  per-request timeout, and the error classes the error-mapping below depends on.

## The design

### Workspace layout

```
korrel8r/
  schemas/
    datasources/korrel8r-datasource/korrel8r-datasource.cue
    queries/korrel8r-query/query.cue
  sdk/go/
    datasource/
    query/
  src/
    datasources/korrel8r-datasource/
      Korrel8rDatasource.tsx           # ported ~verbatim from today's Korrel8rDatasource.tsx
      Korrel8rDatasourceEditor.tsx
      korrel8r-datasource-types.ts
      index.ts
    queries/korrel8r-graph-query/
      Korrel8rGraphQuery.tsx           # plugin entry point: getGraphData, dependsOn
      get-graph-data.ts                # the conversion; replaces toTopologyGraph.ts
      graphError.ts                    # ported; builds the single error message (see below)
      nodeIcon.ts                      # ported; maps classes to Canvas icon-registry names
      k8sClass.ts                      # ported unchanged (versionless k8s class matching)
      queryCompletion.ts               # ported unchanged (domain:class autocompletion)
      Korrel8rQueryInput.tsx           # ported, re-parented from the panel's Query tab
      Korrel8rGoalsInput.tsx           # ported, re-parented
      Korrel8rGraphQueryEditor.tsx     # the editor: start query, mode, goals/depth, limit, datasource
      korrel8r-query-types.ts          # Korrel8rGraphQuerySpec
      index.ts
```

### `Korrel8rDatasource`

Carried over in substance from `korrel8r/src/plugins/korrel8r-datasource/`: `Korrel8rDatasourceSpec`
(`directUrl`, `proxy`, `timeoutSeconds`), the response-shape guards (`isGraph`, `validQueries`,
`validCount`), `Korrel8rHTTPError`/`Korrel8rResponseError`, the request-timeout wrapper, and the
editor (direct URL vs proxy fields). No behaviour change.

### `Korrel8rGraphQuery` spec

```ts
export interface Korrel8rGraphQuerySpec {
  startQuery?: string;
  mode?: 'neighbors' | 'goals';         // defaults to neighbors
  goals?: string;                        // goal classes, comma/newline separated
  depth?: number;                        // required for neighbors; 0 = start only
  limit?: number;                        // omit for server default
  datasource?: DatasourceSelectValue<Korrel8rDatasourceSelector>;
}
```

Same fields as today's `Korrel8rGraphPanelOptions` (DEFAULT_NEIGHBOR_DEPTH = 2 unchanged), except
`datasourceName?: string` becomes `datasource?: DatasourceSelectValue<...>` — the standard upstream
pattern (`tempo-trace-query`'s `TempoTraceQuerySpec.datasource` is the template), resolved via
`datasourceSelectValueToSelector` + `context.datasourceStore.getDatasourceClient`. This closes
README TODO 4 (replace the datasource-name text field with Perses's datasource picker).

### `getGraphData`: the conversion (replaces `toTopologyGraph.ts`)

One Korrel8r REST graph → one `GraphData`. Table, by spec rule:

| Rule | Prototype (`TopologyNode`/`TopologyEdge`) | `GraphData` |
|------|---|---|
| 15 | `node.class` → `TopologyNode.id` | `node.class` → `GraphDataNode.id` |
| 16 | `isStart`/`isGoal` booleans | a `badge` (text `start` / `goal`) — Canvas has no emphasis concept (master design, "Deliberately not in the model") |
| 17 | `label` (stripped/truncated class name), `count` text | `label`; count → a `badge` (`count`, or `highestQueryCount/count` when >1 query) |
| 18 | n/a (renderer looks up `nodeIcon(id)` itself) | `icon`: exact-class → versionless-k8s → domain → *no icon* (Canvas draws a plain box; no generic "cluster" fallback icon exists in Canvas's registry, and none is needed — see "Icon mapping") |
| 17 | `highestQueryCount/count` (highest per-query count over the node's own total `count`) | **deviation, decided 2026-12-15, refined 2026-12-15:** `getGraphData` stably sorts each node's `queries` by count descending (ties keep Korrel8r's original relative order) **once**, and that one sorted array drives the badge, `attributes`, and the menu — not Korrel8r's own ordering, which is not a documented contract. The count badge is `String(sorted[0].count)` for one query, or `` `${sorted[0].count}/${sum of all queries' counts}` `` for more than one; `node.count` itself is not used. |
| 19 | `queries[].statuses[]` severity classification | per-query severity → `badge`s; worst severity across all queries → node `status` |
| 19 | n/a | `menu` title = node id (today's menu header); one `GraphMenuItem` per **sorted** query, `label` = query string, `badges` = count + status chips, `url` = unset here (left for the host resolver via `attributes`), `attributes` = `{ query, class }` — the menu's top entry is always `sorted[0]`, the same query the node's own badge/`attributes` use |
| 25 | clicking a node (no menu) invokes `onNodeClick` | clicking a node is equivalent to clicking its **highest-count query** (`sorted[0]`, decided 2026-12-15): `GraphDataNode.attributes` carries that query, so the node is directly clickable through the host resolver without opening the menu, and it is also the menu's top entry |
| 20 | `localStorage`-persisted layout direction | dropped (master design, PR 1b: layout direction is transient session state, not data) |
| 25–26 | click opens menu; copy button | menu only, no copy (Non-goals) |
| 27 | `ruleNames` merged per class pair → one edge | `edges[].label`/`tooltip` = joined rule names; `edges[].id` = `` `${source}->${target}` `` only when the pair repeats (optional per `GraphData`) |

No `GraphDataNode.tooltip` is set by the conversion — nothing in the prototype has a per-node
tooltip today (menu entries show the query text within the menu itself); if parity review finds one
is wanted (e.g. the full un-truncated class name), add it then.

### Icon mapping

Builder-confirmed during brainstorming: Canvas's icon registry (plugins#1005, merged into `main`
at `29810387`) already covers almost everything `nodeIcon.ts` needs — `ChartGantt` (trace, exact match for
`faChartGantt`), `ChartLine` (metric, exact match for `faChartLine`), `Bell` (alert), `Harddisk`
(`k8s:Node`), `FolderOutline` (`k8s:Namespace`), `ContentDuplicate` (`k8s:ReplicaSet`),
`FileLockOutline` (`k8s:Secret`), `History` (`k8s:CronJob`), `CubeOutline`/`Server` (pods/workloads),
`Kubernetes` (the `k8s` domain), `Network`/`NetworkOutline` (netflow). The exact-name mapping table
is a lookup table, not a design decision. Resolved 2026-12-16 (after PR 2 renamed the spec types):
the mapping covers every class the old panel had plus `k8s:Job`, rbac, `NetworkPolicy`, CRD and
kubevirt VM/VMI; five icons were added to the Canvas registry in PR 3a
(`Briefcase`, `RecordCircleOutline`, `FormatListChecks`, `DotsHexagon`, `HexagonMultipleOutline`).
The final table lives in the PR 3b plan's Task 4.

### Attributes on nodes and edges (resolved 2026-12-14, refined 2026-12-15 twice)

The master design says every node, edge and menu entry carries Korrel8r data in `attributes` for the
host resolver, but a node can have several queries and a merged edge several rules, so neither has
one `query` to carry on its face. Resolved: a node's `attributes` carries its **highest-count
query** — `GraphDataNode.attributes = { query: sorted[0]?.query, class: node.class }`, where `sorted`
is `node.queries` stably sorted by count descending (the same sort the menu and the badge use; see
rule 17 above). The `query` key is omitted, not set to `undefined`, when the node has no queries at
all. This is a deliberate choice not to trust Korrel8r's own ordering (robustness, decided
2026-12-15): even though Korrel8r returns queries highest-count-first today, sorting explicitly means
the node's click target, its badge's numerator, and the menu's top entry agree by construction,
regardless of what order the server happens to return. This restores rule 25's
direct-click-a-node path (today's `onNodeClick`) without going through the menu.
`GraphDataEdge.attributes = { source, target, ruleNames }` (unchanged — a merged edge still has no
single representative rule). `GraphMenuItem.attributes = { query, class }` carries each entry's own query,
unchanged, now in sorted order.

### Unconfigured query (resolved 2026-12-14, builder call)

Rule 6 ("no request while the configuration has a problem; a status message is shown instead") is
outside the ported rule range (15–27) and has no generic-query-error equivalent. Resolved, following
the upstream precedent at `tempo-trace-query/get-trace-data.ts` (empty/unset query returns
`{ searchResult: [] }` with a `console.error`, no user-visible message): `getGraphData` returns an
empty `GraphData` (no request made) when `startQuery` is unset, or when `mode: 'goals'` has no
goals, logging to console. This is a real, accepted fidelity loss versus the prototype's actionable
in-panel instructions ("Enter a query as domain:class:selector in Query.") — Canvas's generic empty
state shows instead. `get-graph-data.test.ts` covers both unconfigured cases.

### Error mapping

`getGraphData` wraps the datasource call; on failure, builds one message string from today's
`errorAdvice`/`errorMessage`/`errorBody` logic (ported from `graphError.ts`) and throws
`new Error(message)`:

- Korrel8r's own `{"error": ...}` string when present, else the JS error message, **then** the
  advice sentence appended (rules 12–14), e.g. `"Korrel8r returned an error: <msg>. Check the graph
  query and datasource configuration."`
- The HTTP 503 "Application is not available" (OpenShift router) special case (rule 13) keeps its
  distinct message: `"Korrel8r is unavailable (HTTP 503). Check the route, service endpoints, pods,
  and proxy configuration."`
- Rule 10's "no response" / "empty graph" distinction collapses: a thrown error is the generic
  query-error path (Perses shows `ErrorAlert`); a successful-but-empty graph (`nodes: []`) becomes a
  `GraphData` with empty `nodes`/`edges` and however Canvas already renders an empty `GraphQuery`
  source — Canvas's behaviour, not this PR's to design.

### Query editor

`Korrel8rGraphQueryEditor` re-parents, functionally unchanged, from
`Korrel8rGraphPanelQueryEditor.tsx`: start-query input with `domain:class` autocompletion
(`queryCompletion.ts`, unchanged), mode select, goals chip input (`Korrel8rGoalsInput.tsx`) or depth
field depending on mode, limit field, plus the new datasource picker (replacing the Settings tab's
free-text field — rules 29–33, minus the now-removed Settings tab since datasource selection moves
to the query editor's own datasource field, the upstream-standard location). Domain/class metadata
loading (rule 30, 5-minute cache, no retry) and numeric-field validation (rule 32) port unchanged.

### Testing

- Unit: `get-graph-data.test.ts` (ported `toTopologyGraph.test.ts` cases, re-targeted at `GraphData`
  shapes), `nodeIcon.test.ts`, `graphError.test.ts` → the new single-message assertions, `k8sClass`
  and `queryCompletion` tests carried over unchanged.
- Datasource: `Korrel8rDatasource.test.ts` carried over unchanged (mocked fetch).
- Editor: carried-over editor tests for the autocompletion, goals input, numeric fields.
- Live check (development-time only, not CI): call `getGraphData` against the snoflake cluster
  through `mcp__korrel8r` with a handful of representative start queries (neighbors and goals modes)
  to confirm the conversion handles real response shapes, not just the fixtures the prototype's
  tests were written against. Findings that surface a fixture gap get a new unit test; the live
  check itself is not committed as a test.
- CUE/Go SDK schema tests and `make lint-plugins`/`checkformat-cue`/`checklicense`/`checkdocs`, as
  every plugin change requires.

## Left to the builder

- The exact `nodeIcon` class→icon-name lookup table (Canvas registry names).
- Whether `Korrel8rDatasource.integration.test.ts` is preserved as an opt-in test in the new
  workspace, and under what run condition (matching today's convention).
- Exact `GraphDataEdge.id` scheme when a class pair repeats (only needed when `GraphData` requires
  disambiguation; most graphs have at most one edge per pair).
- Whether a node tooltip is worth adding (e.g. full un-truncated class name) — not in the prototype
  today, so not required, but cheap if parity review wants it.
- Go SDK and CUE schema field names/shapes beyond the TS spec above, following `json/`'s and
  `tempo/`'s conventions for a datasource+query pair.
