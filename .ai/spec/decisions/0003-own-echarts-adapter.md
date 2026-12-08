# 0003: Own ECharts adapter instead of Perses `EChart`

**Status:** Accepted
**Date:** 2026-11 (recorded retroactively from code comments)

## Context

Perses's `EChart` component does not register `GraphChart`, does not forward `graphroam` payloads, and does not observe container resizes. In a federated host, chart registration and initialization must use the same ECharts core instance.

## Decision

`TopologyChart.tsx` is a small adapter that registers `GraphChart`, `TooltipComponent` and `CanvasRenderer` on the shared `echarts` singleton, initializes the instance, wires click/contextmenu/graphroam/drag events, and uses a `ResizeObserver`. Layout is computed with Dagre; edge bends are emulated with invisible waypoint nodes.

## Consequences
- Full control over zoom/pan/drag behavior; more code to maintain (and test).
- `echarts` must remain a shared singleton in the federation config.
