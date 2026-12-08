# Graph Rendering

## Module Map

| File                                                                         | Key Symbols                                                                                                                             | Responsibility                                                                                                                                                                       |
|------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `toTopologyGraph.ts`                                                         | `toTopologyGraph`, `TopologyGraph`, `byId`                                                                                              | Korrel8r graph → renderer-neutral nodes/edges; start/goal flags. Edge ids are `start->goal#index`.                                                                                   |
| `topologyLayout.ts`                                                          | `layoutTopology`, `topologyCanvasSize`, `displayName`, `displayCount`, `nodeLabelWidth` | Dagre layout (node positions), natural canvas size, label text.                                                                             |
| `topologyOption.ts`                                                          | `topologyOption`, `severity`, `topologyLabelMetrics`, `TOPOLOGY_SERIES_ID`                                                              | Builds the ECharts `graph` series option: nodes, links (parallel edges curved apart), tooltips, badges, theme colors.                                                             |
| `nodeIcon.ts`, `KubernetesIcon.tsx`                                          | `nodeIcon`                                                                                                                              | Class/domain → inline SVG markup (Font Awesome, PatternFly, Kubernetes logo).                                                                                                        |
| `TopologyChart.tsx`                                                          | `TopologyChart`                                                                                                   | Thin ECharts adapter: init/dispose, event wiring, resize observer. Hands the live instance to its parent through `onInstance`.                                         |
| `Korrel8rTopology.tsx`                                                       | `Korrel8rTopology`, `TopologyActions`                                                                                                   | Orchestrates layout, fit scale, zoom, click routing, query menu, toolbar.                                                                                           |
| `useZoom.ts`, `useElementSize.ts`, `useLayoutDirection.ts` |                                                                                                                                         | Mirror ECharts zoom into React (`getZoom()` reads the live zoom without rendering); measure a viewport ref (`useElementSize(ref)`); persist direction. |
| `TopologyToolbar.tsx`, `QueryMenu.tsx`                                       |                                                                                                                                         | Floating controls; node query context menu with copy.                                                                                                                                |
| `korrel8r/src/plugins/korrel8r-graph-panel/*.test.ts(x)`                     |                                                                                                                                         | Heavy unit coverage, esp. `Korrel8rTopology.test.tsx`, `TopologyChart.test.ts`, `topologyLayout.test.ts`.                                                                            |

## Data Flow

```
Korrel8rGraph ─toTopologyGraph─▶ TopologyGraph (memoized in panel component)
  └─ Korrel8rTopology
       positions = layoutTopology(graph, direction)
       fitScale = min(1, viewport / naturalSize)
       topologyOption(graph, positions, fitScale, zoom, palette)
         └─ TopologyChart.setOption(option, true)
  ECharts events ─▶ TopologyChart ─▶ Korrel8rTopology handlers
       click edge → edge → onEdgeClick
       click node label (multi-query) → QueryMenu ; else onNodeClick
       contextmenu node → QueryMenu → onQuerySelect / clipboard
       graphroam → useZoom.updateZoom
```

## Key Abstractions

- **Parallel edges:** each edge is one link (id = edge id). Edges between the same pair of nodes get alternating `curveness` so they stay distinguishable. No edge routing.
- **ECharts owns zoom/pan:** the chart fills the viewport and `roam` handles pan and zoom. `useZoom` tracks the live series zoom only to keep label metrics in step. Nodes are not draggable. "Fit to Screen" resets zoom and centre.
- **Stable identity:** the panel memoizes `topology` on `data`, start query and goals so unrelated renders (fetch progress, resize) do not reset user zoom; an effect keyed on `graph` and `direction` resets zoom when either changes.
- **Callbacks:** node, edge and query actions come only from `TopologyActionsContext`; `Korrel8rTopology` takes no callback props.

## Integration Points

| Consumer           | Provider                          | Mechanism                                                                                   |
|--------------------|-----------------------------------|---------------------------------------------------------------------------------------------|
| `TopologyChart`    | ECharts core                      | `use([GraphChart, TooltipComponent, CanvasRenderer])`; shared singleton `echarts` from host |
| `Korrel8rTopology` | MUI theme                         | `useTheme().palette` → colors                                                               |
| Embedding app      | `TopologyActionsContext.Provider` | node/edge/query callbacks (demo uses this)                                                  |
| Layout             | `@dagrejs/dagre`                  | multigraph, `rankdir` LR/TB, `nodesep` 12, `ranksep` 16                                     |

## Implementation Notes

- Perses's own `EChart` component is not used: it doesn't register `GraphChart`, forward `graphroam` events, or observe container resizes (`decisions/0003-own-echarts-adapter.md`).
- Event handlers (and `onInstance`) are stored in a ref updated in `useLayoutEffect` (post-commit) so discarded concurrent renders never reach the chart.
- `Korrel8rTopology` owns the `chart` ref; `TopologyChart` reports the instance through `onInstance` rather than mutating a ref prop (React Compiler / React Doctor immutability rules). The query menu is keyed per opening so its copy status starts clean.
- Label widths are approximated from character classes (`textWidth`) because ECharts draws labels in fixed screen pixels.
- Icons are SVG strings (ECharts image symbols), not React elements.
