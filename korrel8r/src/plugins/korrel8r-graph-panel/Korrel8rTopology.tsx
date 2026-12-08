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
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { QueryMenu } from './QueryMenu';
import type { QueryMenuState } from './QueryMenu';
import { TopologyActionsContext } from './TopologyActionsContext';
import { TopologyChart } from './TopologyChart';
import { layoutTopology, topologyCanvasSize } from './topologyLayout';
import { topologyOption } from './topologyOption';
import { TopologyToolbar } from './TopologyToolbar';
import type { TopologyEdge, TopologyGraph, TopologyNode } from './toTopologyGraph';
import { byId } from './toTopologyGraph';
import { useElementSize } from './useElementSize';
import { useLayoutDirection } from './useLayoutDirection';
import { useZoom } from './useZoom';

export interface TopologyActions {
  onNodeClick?: (node: TopologyNode) => void;
  onEdgeClick?: (edge: TopologyEdge) => void;
  onQuerySelect?: (node: TopologyNode, query: TopologyNode['queries'][number]) => void;
}

function graphZoom(instance: ECharts): number {
  const series = instance.getOption().series;
  return Array.isArray(series) ? ((series[0] as { zoom?: number }).zoom ?? 1) : 1;
}

export function Korrel8rTopology({
  graph,
  onRefresh,
}: {
  graph: TopologyGraph;
  onRefresh?: () => void;
}): ReactElement {
  const { palette } = useTheme();
  const actions = useContext(TopologyActionsContext);
  const chart = useRef<ECharts | undefined>(undefined);
  const [direction, setDirection] = useLayoutDirection();
  const viewport = useRef<HTMLDivElement>(null);
  const viewportSize = useElementSize(viewport);
  const [menu, setMenu] = useState<QueryMenuState | null>(null);
  // A new key restarts the menu's transient state (copy status) for each opening.
  const [menuKey, setMenuKey] = useState(0);
  const openMenu = (next: QueryMenuState): void => {
    setMenu(next);
    setMenuKey((key) => key + 1);
  };
  const nodes = useMemo(() => byId(graph.nodes), [graph.nodes]);
  const edges = useMemo(() => byId(graph.edges), [graph.edges]);
  const positions = useMemo(() => layoutTopology(graph, direction), [graph, direction]);
  // Shrink the layout to fit the viewport; ECharts' roam handles pan and zoom from there.
  const fitScale = useMemo(() => {
    if (!viewportSize.width || !viewportSize.height) return 1;
    const natural = topologyCanvasSize(graph, positions);
    return Math.min(1, viewportSize.width / natural.width, viewportSize.height / natural.height);
  }, [graph, positions, viewportSize]);
  const { getZoom, updateZoom, zoom, resetZoom } = useZoom({ chart, fitScale });
  useEffect(() => {
    resetZoom();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- resetZoom has a stable identity (useCallback on a ref); graph and direction are the reset triggers. react-hooks/exhaustive-deps requires it, this rule rejects it.
  }, [graph, direction, resetZoom]);
  const option = useMemo(
    // The live zoom is read on demand: it must not retrigger the option, ECharts owns roam.
    () => topologyOption(graph, positions, fitScale, getZoom(), palette),
    [graph, positions, fitScale, palette, getZoom],
  );

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%', minHeight: 0 }}>
      <Box
        ref={viewport}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a chart container, not an <img>
        role="img"
        aria-label={`Korrel8r graph with ${graph.nodes.length} nodes and ${graph.edges.length} edges`}
        sx={{ width: '100%', height: '100%' }}
      >
        <TopologyChart
          option={option}
          onInstance={(instance) => {
            chart.current = instance;
          }}
          onRoam={(instance) => {
            const next = graphZoom(instance);
            if (next !== getZoom()) updateZoom(next, false, instance);
          }}
          onClick={(params) => {
            if (params.dataType === 'edge') {
              const edge = edges.get(params.name ?? '');
              if (edge) actions.onEdgeClick?.(edge);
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
              actions.onNodeClick?.(node);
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
      <TopologyToolbar
        onToggleDirection={() => setDirection(direction === 'LR' ? 'TB' : 'LR')}
        onZoomIn={() => zoom(1.25)}
        onZoomOut={() => zoom(0.8)}
        onFit={resetZoom}
        onRefresh={onRefresh}
      />
      <QueryMenu
        key={menuKey}
        menu={menu}
        onClose={() => setMenu(null)}
        onQuerySelect={(node, query) => actions.onQuerySelect?.(node, query)}
      />
    </Box>
  );
}
