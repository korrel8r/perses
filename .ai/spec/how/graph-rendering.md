# Graph Rendering

## Module Map

| File                                                                         | Key Symbols                                                                                                                             | Responsibility                                                                                                                                                                       |
|------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `toTopologyGraph.ts`                                                         | `toTopologyGraph`, `TopologyGraph`, `byId`                                                                                              | Korrel8r graph → renderer-neutral nodes/edges; start/goal flags. Edge ids are `start->goal#index`.                                                                                   |
| `topologyLayout.ts`                                                          | `layoutTopologyWithRoutes`, `interpolateRoutes`, `routeSegments`, `topologyCanvasSize`, `displayName`, `displayCount`, `nodeLabelWidth` | Dagre layout (positions + edge bend points), re-anchoring routes after drags, canvas sizing, label text.                                                                             |
| `topologyOption.ts`                                                          | `topologyOption`, `severity`, `topologyLabelMetrics`, `TOPOLOGY_SERIES_ID`                                                              | Builds the ECharts `graph` series option: nodes, waypoint pseudo-nodes, segmented links, tooltips, badges, theme colors.                                                             |
| `nodeIcon.ts`, `KubernetesIcon.tsx`                                          | `nodeIcon`                                                                                                                              | Class/domain → inline SVG markup (Font Awesome, PatternFly, Kubernetes logo).                                                                                                        |
| `TopologyChart.tsx`                                                          | `TopologyChart`, `listenForNodeDrags`                                                                                                   | Thin ECharts adapter: init/dispose, event wiring, resize observer, drag capture. Hands the live instance to its parent through `onInstance`.                                         |
| `Korrel8rTopology.tsx`                                                       | `Korrel8rTopology`, `TopologyActions`                                                                                                   | Orchestrates layout, zoom, pan, drag state, fit/reset, click routing, query menu, toolbar.                                                                                           |
| `useZoom.ts`, `useGraphPan.ts`, `useElementSize.ts`, `useLayoutDirection.ts` |                                                                                                                                         | Mirror ECharts zoom into React (`getZoom()` reads the live zoom without rendering); grow scroll surface with pan; measure a viewport ref (`useElementSize(ref)`); persist direction. |
| `TopologyToolbar.tsx`, `QueryMenu.tsx`                                       |                                                                                                                                         | Floating controls; node query context menu with copy.                                                                                                                                |
| `korrel8r/src/plugins/korrel8r-graph-panel/*.test.ts(x)`                     |                                                                                                                                         | Heavy unit coverage, esp. `Korrel8rTopology.test.tsx`, `TopologyChart.test.ts`, `topologyLayout.test.ts`.                                                                            |

## Data Flow

```
Korrel8rGraph ─toTopologyGraph─▶ TopologyGraph (memoized in panel component)
  └─ Korrel8rTopology
       layoutTopologyWithRoutes(graph, direction) → {positions, routes}
       moved (user drags) ──interpolateRoutes──▶ routed
       displayedPositions = positions ∪ moved
       fitScale = min(1, viewport / naturalSize)
       topologyOption(graph, displayedPositions, fitScale, zoom, palette, routed)
         └─ TopologyChart.setOption(option, true)
  ECharts events ─▶ TopologyChart ─▶ Korrel8rTopology handlers
       click edge segment → routeSegments map → edge → onEdgeClick
       click node label (multi-query) → QueryMenu ; else onNodeClick
       contextmenu node → QueryMenu → onQuerySelect / clipboard
       graphroam → useZoom.updateZoom / useGraphPan.addPan
       zrender dragend → onNodeMoved → setMoved
```

## Key Abstractions

- **Waypoint pseudo-nodes:** ECharts graph links cannot have bend points, so each Dagre bend becomes an invisible, non-draggable node (`__korrel8r_waypoint__:<edgeId>:<i>`) and each edge becomes a chain of straight segment links (`<edgeId>:segment:<i>`), arrow only on the last. `routeSegments` maps segment ids back to the edge for clicks.
- **ECharts owns zoom/pan:** `useZoom` mirrors the live series zoom into React state only to size the scroll surface and label metrics; `useGraphPan` enlarges the scroll area by twice the pan offset so panned nodes stay reachable.
- **Fit vs reset:** "fit" snapshots current displayed positions as `fittedPositions` (new sizing base, no node moves); "reset" clears `moved` and `fittedPositions`. Both live in one `ViewState` tagged with the `graph` and `direction` it belongs to; a different graph or direction reads as the empty state (derived during render, no effect), so a new graph never shows stale drags.
- **Stable identity:** the panel memoizes `topology` on `data`, start query and goals so unrelated renders (fetch progress, resize) do not reset user zoom/drag (the dragged/fitted state is discarded when the `graph` or `direction` identity changes; an effect keyed on them also resets zoom and pan).
- **Callback resolution:** prop callback ?? `TopologyActionsContext` callback.

## Integration Points

| Consumer           | Provider                          | Mechanism                                                                                   |
|--------------------|-----------------------------------|---------------------------------------------------------------------------------------------|
| `TopologyChart`    | ECharts core                      | `use([GraphChart, TooltipComponent, CanvasRenderer])`; shared singleton `echarts` from host |
| `Korrel8rTopology` | MUI theme                         | `useTheme().palette` → colors                                                               |
| Embedding app      | `TopologyActionsContext.Provider` | node/edge/query callbacks (demo uses this)                                                  |
| Layout             | `@dagrejs/dagre`                  | multigraph, `rankdir` LR/TB, `nodesep` 12, `ranksep` 16                                     |

## Implementation Notes

- Perses's own `EChart` component is not used: it doesn't register `GraphChart`, forward `graphroam` payloads, or observe container resizes (`decisions/0003-own-echarts-adapter.md`).
- Node drag end is read from ZRender `dragend` on the parent Symbol group (`target.parent.x/y`), because ECharts `mouseup` loses the node target outside the canvas.
- A capture-phase `window` mousedown listener stops non-left buttons reaching ZRender; otherwise a right-press that opens the context menu leaves a drag armed.
- Event handlers (and `onInstance`) are stored in a ref updated in `useLayoutEffect` (post-commit) so discarded concurrent renders never reach the chart.
- `Korrel8rTopology` owns the `chart` ref; `TopologyChart` reports the instance through `onInstance` rather than mutating a ref prop (React Compiler / React Doctor immutability rules). The query menu is keyed per opening so its copy status starts clean.
- Label widths are approximated from character classes (`textWidth`) because ECharts draws labels in fixed screen pixels.
- Icons are SVG strings (ECharts image symbols), not React elements.
