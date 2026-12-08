// Copyright The Perses Authors
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { Box, useTheme } from '@mui/material';
import type { ECharts } from 'echarts/core';
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { QueryMenu } from './QueryMenu';
import type { QueryMenuState } from './QueryMenu';
import { TopologyActionsContext } from './TopologyActionsContext';
import { TopologyChart } from './TopologyChart';
import { interpolateRoutes, layoutTopologyWithRoutes, routeSegments, topologyCanvasSize } from './topologyLayout';
import type { LayoutDirection } from './topologyLayout';
import { topologyOption } from './topologyOption';
import { TopologyToolbar } from './TopologyToolbar';
import type { TopologyEdge, TopologyGraph, TopologyNode } from './toTopologyGraph';
import { byId } from './toTopologyGraph';
import { useElementSize } from './useElementSize';
import { useGraphPan } from './useGraphPan';
import { useLayoutDirection } from './useLayoutDirection';
import { useZoom } from './useZoom';

export interface TopologyActions {
  onNodeClick?: (node: TopologyNode) => void;
  onEdgeClick?: (edge: TopologyEdge) => void;
  onQuerySelect?: (node: TopologyNode, query: TopologyNode['queries'][number]) => void;
}

type Positions = ReadonlyMap<string, { x: number; y: number }>;
const NO_MOVES: Positions = new Map();

/**
 * Node arrangement the user has changed, valid only for the graph and layout
 * direction it was made for: a different graph or direction starts again from
 * the calculated layout.
 */
interface ViewState {
  graph: TopologyGraph;
  direction: LayoutDirection;
  moved: Positions;
  fitted: Positions | null;
}

function graphZoom(instance: ECharts): number {
  const series = instance.getOption().series;
  return Array.isArray(series) ? ((series[0] as { zoom?: number }).zoom ?? 1) : 1;
}

export function Korrel8rTopology({
  graph,
  onNodeClick,
  onEdgeClick,
  onQuerySelect,
  onRefresh,
}: {
  graph: TopologyGraph;
  onRefresh?: () => void;
} & TopologyActions): ReactElement {
  const { palette } = useTheme();
  const actions = useContext(TopologyActionsContext);
  const chart = useRef<ECharts | undefined>(undefined);
  const fitting = useRef(false);
  const [direction, setDirection] = useLayoutDirection();
  const { panOffset, addPan, resetPan } = useGraphPan();
  const viewport = useRef<HTMLDivElement>(null);
  const viewportSize = useElementSize(viewport);
  const [view, setView] = useState<ViewState>({ graph, direction, moved: NO_MOVES, fitted: null });
  const viewIsCurrent = view.graph === graph && view.direction === direction;
  const moved = viewIsCurrent ? view.moved : NO_MOVES;
  const fittedPositions = viewIsCurrent ? view.fitted : null;
  // The latest view, restarted if it belongs to another graph or direction.
  const currentView = (previous: ViewState): ViewState =>
    previous.graph === graph && previous.direction === direction
      ? previous
      : { graph, direction, moved: NO_MOVES, fitted: null };
  const [menu, setMenu] = useState<QueryMenuState | null>(null);
  // A new key restarts the menu's transient state (copy status) for each opening.
  const [menuKey, setMenuKey] = useState(0);
  const openMenu = (next: QueryMenuState): void => {
    setMenu(next);
    setMenuKey((key) => key + 1);
  };
  const nodes = useMemo(() => byId(graph.nodes), [graph.nodes]);
  const edges = useMemo(() => byId(graph.edges), [graph.edges]);
  const layout = useMemo(() => layoutTopologyWithRoutes(graph, direction), [graph, direction]);
  const positions = layout.positions;
  const segments = useMemo(() => routeSegments(graph, layout.routes), [graph, layout.routes]);
  const routed = useMemo(() => interpolateRoutes(graph, layout, moved), [graph, layout, moved]);
  const displayedPositions = useMemo(() => new Map([...positions, ...moved]), [positions, moved]);
  const fitBase = fittedPositions ?? positions;
  const naturalSize = useMemo(
    () => topologyCanvasSize(graph, fitBase, fitBase, 1, (fittedPositions ? routed : layout.routes).values()),
    [graph, fitBase, fittedPositions, routed, layout.routes],
  );
  const fitScale =
    viewportSize.width && viewportSize.height
      ? Math.min(1, viewportSize.width / naturalSize.width, viewportSize.height / naturalSize.height)
      : 1;
  const { zoomLevel, getZoom, updateZoom, zoom, resetZoom: resetChartZoom } = useZoom({ chart, fitScale });
  const resetZoom = useCallback(() => {
    resetChartZoom();
    resetPan();
  }, [resetChartZoom, resetPan]);
  const canvasSize = useMemo(() => {
    // After fitting, measure subsequent drags from that fitted arrangement,
    // not from the original layout (which may be far away).
    const size = topologyCanvasSize(graph, fitBase, displayedPositions, zoomLevel, routed.values());
    // ECharts pans inside its own canvas; useGraphPan grows the scroll
    // surface around the pan so nodes remain reachable after leaving the
    // viewport.
    return {
      width: Math.ceil(Math.max(viewportSize.width, size.width * fitScale) + 2 * Math.abs(panOffset.x)),
      height: Math.ceil(Math.max(viewportSize.height, size.height * fitScale) + 2 * Math.abs(panOffset.y)),
    };
  }, [graph, fitBase, displayedPositions, zoomLevel, fitScale, viewportSize, panOffset, routed]);
  const previousSize = useRef(canvasSize);
  useLayoutEffect(() => {
    if (viewport.current) {
      if (fitting.current) {
        viewport.current.scrollLeft = 0;
        viewport.current.scrollTop = 0;
      } else {
        viewport.current.scrollLeft += (canvasSize.width - previousSize.current.width) / 2;
        viewport.current.scrollTop += (canvasSize.height - previousSize.current.height) / 2;
      }
    }
    fitting.current = false;
    previousSize.current = canvasSize;
  }, [canvasSize, viewport]);
  useEffect(() => {
    resetZoom();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- resetZoom has a stable identity (useCallback on a ref); graph and direction are the reset triggers. react-hooks/exhaustive-deps requires it, this rule rejects it.
  }, [graph, direction, resetZoom]);
  const option = useMemo(
    // The live zoom is read on demand: it must not retrigger the option, ECharts owns roam.
    () => topologyOption(graph, displayedPositions, fitScale, getZoom(), palette, routed),
    [graph, displayedPositions, fitScale, palette, getZoom, routed],
  );

  // Fit the current (possibly dragged) arrangement without moving nodes.
  const fitToScreen = (): void => {
    fitting.current = true;
    resetZoom();
    setView((previous) => ({ ...currentView(previous), fitted: new Map(displayedPositions) }));
    if (viewport.current) {
      viewport.current.scrollLeft = 0;
      viewport.current.scrollTop = 0;
    }
  };
  // Restore the calculated layout and default view.
  const resetView = (): void => {
    resetZoom();
    setView({ graph, direction, moved: NO_MOVES, fitted: null });
  };
  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%', minHeight: 0 }}>
      <Box
        ref={viewport}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a scrollable chart container, not an <img>
        role="img"
        aria-label={`Korrel8r graph with ${graph.nodes.length} nodes and ${graph.edges.length} edges`}
        sx={{ width: '100%', height: '100%', overflow: 'auto' }}
      >
        <Box
          sx={{
            width: `max(100%, ${canvasSize.width}px)`,
            height: `max(100%, ${canvasSize.height}px)`,
          }}
        >
          <TopologyChart
            option={option}
            onInstance={(instance) => {
              chart.current = instance;
            }}
            onRoam={(instance, event) => {
              const next = graphZoom(instance);
              if (next !== getZoom()) updateZoom(next, false, instance);
              if (event?.dx || event?.dy) addPan(event.dx, event.dy);
            }}
            onNodeMoved={(name, position) =>
              setView((previous) => {
                const base = currentView(previous);
                return { ...base, moved: new Map(base.moved).set(name, position) };
              })
            }
            onClick={(params) => {
              if (params.dataType === 'edge') {
                const edge = segments.get(params.name ?? '') ?? edges.get(params.name ?? '');
                if (edge) (onEdgeClick ?? actions.onEdgeClick)?.(edge);
                return;
              }
              if (params.dataType !== 'node') return;
              const node = nodes.get(params.name ?? '');
              if (!node || node.unavailableReason) return;
              // Clicking the label opens query choices; clicking the icon
              // delegates node selection to the embedding application.
              if (node.queries.length > 1 && params.event?.target?.type === 'text' && params.event.event) {
                openMenu({
                  node,
                  x: params.event.event.clientX ?? 0,
                  y: params.event.event.clientY ?? 0,
                });
              } else {
                (onNodeClick ?? actions.onNodeClick)?.(node);
              }
            }}
            onContextMenu={(params) => {
              if (params.dataType !== 'node') return;
              const node = nodes.get(params.name ?? '');
              const event = params.event?.event;
              if (node && event) {
                event.preventDefault();
                openMenu({ node, x: event.clientX ?? 0, y: event.clientY ?? 0 });
              }
            }}
          />
        </Box>
      </Box>
      <TopologyToolbar
        onToggleDirection={() => setDirection(direction === 'LR' ? 'TB' : 'LR')}
        onZoomIn={() => zoom(1.25)}
        onZoomOut={() => zoom(0.8)}
        onFit={fitToScreen}
        onReset={resetView}
        onRefresh={onRefresh}
      />
      <QueryMenu
        key={menuKey}
        menu={menu}
        onClose={() => setMenu(null)}
        onQuerySelect={(node, query) => (onQuerySelect ?? actions.onQuerySelect)?.(node, query)}
      />
    </Box>
  );
}
