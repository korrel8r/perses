# Korrel8r Graph Panel

The `Korrel8rGraphPanel` plugin requests a Korrel8r neighbors or goals graph from a start query over the dashboard time range and renders it as an interactive, auto-laid-out topology. A custom **Query** tab edits the request; a **Settings** tab selects the datasource.

## Behavioral Rules

### Spec

1. Spec fields (all optional, closed schema): `startQuery: string`, `mode: "neighbors" | "goals"`, `goals: string`, `datasourceName: string`, `depth: int >= 0`, `limit: int >= 1`.
2. New panels start as `{mode: "neighbors", depth: 2}`. Missing `mode` means `neighbors`; missing `depth` means 2 (`DEFAULT_NEIGHBOR_DEPTH`).
3. `goals` is a list of `domain:class` names separated by commas and/or newlines; blanks are ignored. The editor writes it back joined with `", "`.
4. Missing `datasourceName` selects the default `Korrel8rDatasource`.
5. The panel hides Perses's built-in query editor and supports no Perses query types.

### Request

6. No request is made while the configuration has a problem; instead a status message is shown:
   - empty start query → "Set a Korrel8r query in Query."
   - start query not `domain:class:selector` (non-empty, colon-free, whitespace-free domain and class; any selector) → "Enter a query as domain:class:selector in Query."
   - goals mode with no goals → "Set at least one goal class in Query."
7. The request `start` is `{queries: [trimmed startQuery], constraint: {start, end, limit?}}` where start/end are the dashboard's absolute time range in ISO 8601 and `limit` is included only when set.
8. Neighbors mode sends `depth`; goals mode sends the parsed goals. Options of the inactive mode do not affect the request or its cache key.
9. The panel shows a loading placeholder while fetching (including refetch), and a refresh button in every state; refresh re-issues the same request.

### Results and errors

10. A non-empty valid graph renders as a topology. A valid graph with no nodes shows an "empty graph" placeholder. No response shows "No Korrel8r graph response."
11. A failed request shows an error notice with title, message and optional advice. A response carrying an `{"error": ...}` body is always shown as an error, never as an empty graph.
12. Error message is Korrel8r's own `error` string when the body has one, else the JS error message.
13. HTTP 503 whose body contains "Application is not available" (OpenShift router page) is shown as "Korrel8r is unavailable (HTTP 503)" with route/endpoint guidance.
14. Advice by error: invalid response → check API version; 401/403 → proxy Secret/token (proxy) or credentials (direct); 404 → URL and proxy allowlist; 502/503/504 → route, service, pods, proxy; other 4xx → query and datasource config; other HTTP → server and proxy logs; timeout → check Korrel8r/network then refresh; other → URL, network, CORS, proxy.

### Rendering

15. Each Korrel8r node becomes one graph node identified by its class; each edge becomes a directed link start→goal. Server ordering is preserved in the model; layout input is sorted by id so server reordering does not reshuffle the layout.
16. A node is marked **start** if its class matches the start query's `domain:class`, and **goal** if it matches a goal class. Matching accepts versionless k8s classes (`k8s:Kind[.group]` matches `k8s:Kind.vN[.group]`).
17. Node label = class without domain prefix, version suffix and braces, first letter capitalised, truncated to 28 chars with `…`; `log:` classes get a " Log" suffix. Count label is `count`, or `highestQueryCount/count` when the node has more than one query.
18. Node icon: exact class icon, else versionless k8s class icon, else domain icon (`alert`, `k8s`, `log`, `metric`, `netflow`, `trace`), else a generic cluster icon.
19. Query statuses are classified by severity: matches `error|critical|fatal` → error; `warn` → warning; otherwise info.
20. Layout is a layered directed layout with routed edges; default direction top-to-bottom (`TB`), toggleable to left-to-right (`LR`). The chosen direction is remembered in browser `localStorage` key `korrel8r.graph.direction`; storage failures fall back to `TB` silently.
21. The graph is scaled down (never up) to fit the panel; the panel height is the Perses content height, or 340 px if unknown.

### Interaction

22. Toolbar: Zoom In (×1.25), Zoom Out (×0.8), Fit to Screen (restores default zoom and pan), Toggle layout direction, Refresh.
23. Nodes are not draggable; the view is panned and zoomed with the mouse (ECharts `roam`).
24. A new graph or direction change resets zoom and pan. Unrelated re-renders preserve them.
25. Clicking a node's label when the node has more than one query opens the query menu; otherwise clicking a node invokes `onNodeClick`. Right-clicking a node opens the query menu. Nodes with `unavailableReason` ignore clicks and show no queries in the menu.
26. The query menu lists the node's queries sorted by count (descending), each with its count, status chips, and a copy-to-clipboard button. Selecting an entry invokes `onQuerySelect(node, query)`. Copy reports "Copied", "Copy failed" or "Copy unavailable" via tooltip and a polite live region.
27. Clicking an edge invokes `onEdgeClick(edge)` with `{id, source, target, ruleNames}`.
28. Callbacks come from component props first, else from `TopologyActionsContext` provided by the embedding application; absent callbacks make the action a no-op.

### Query editor

29. The Query tab has: start query input with `domain:class` autocompletion (only while the cursor is before the selector; completion replaces only `domain:class` and keeps the selector), graph mode select, goal classes (chip input, free text allowed) in goals mode or neighbor depth (required, min 0) in neighbors mode, and result limit (min 1, blank = unset).
30. Domain/class metadata is loaded through the same datasource as the graph, cached 5 minutes, no retry. If loading fails, the editor says so and free typing still works.
31. Unknown domains and classes are flagged ("Unknown domain …", "… is not a … class"); versionless k8s classes are accepted; names containing `$` (dashboard variables) and unknown metadata are not checked. A goal that is not `domain:class` is flagged.
32. Whole-number fields never commit invalid or out-of-range text; the spec keeps its previous value until the text is valid or blank.
33. The Settings tab has a datasource-name text field; blank clears `datasourceName`.

## Configuration Surface

- `startQuery` — Korrel8r query `domain:class:selector`.
- `mode` — `neighbors` (default) or `goals`.
- `goals` — goal classes for goals mode.
- `depth` — neighbor depth; default 2; 0 = start only.
- `limit` — max results per query; unset = server default.
- `datasourceName` — named Korrel8r datasource; unset = default.
- Runtime (not persisted): `TopologyActionsContext` value `{onNodeClick?, onEdgeClick?, onQuerySelect?}`.
- Browser: `localStorage["korrel8r.graph.direction"]` = `"LR"` | `"TB"`.

## Constraints

- Callbacks are runtime-only and must never be stored in the spec.
- The renderer-neutral model (`TopologyGraph`) must not depend on Perses, ECharts or PatternFly.
- Node `unavailableReason` is an embedding-specific extension; Korrel8r never supplies it.

## Planned Changes

| Ticket        | Summary                                                                                                         |
|---------------|-----------------------------------------------------------------------------------------------------------------|
| README TODO 4 | Replace datasource-name text field with Perses's datasource picker.                                             |
| README TODO 5 | Use Perses's native query editor if it gains a graph query type. Upstream plan (discussion 4814, comment 20271404, updated per adrianSepiol's feedback 20315631): add generic `GraphData`/`GraphQuery` to perses/spec + perses/shared (no backend changes, perses/perses#4326) following the JsonQuery precedent: perses/spec#70, perses/shared#249, perses/plugins#770. Korrel8r then ships a GraphQuery plugin converting the REST graph to GraphData. |
| README TODO 6 | Keyboard-accessible node/edge actions; presentation of unavailable nodes; layout for large/cyclic/dense graphs. |
| README TODO 7 | Connect callbacks to navigation in the embedding application.                                                   |
| README TODO 8 | Theme contrast, typography, badges, icon mapping and attribution review.                                        |
