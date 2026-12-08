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

import * as dagre from '@dagrejs/dagre';

import { byId } from './toTopologyGraph';
import type { TopologyEdge, TopologyGraph, TopologyNode } from './toTopologyGraph';

export type LayoutDirection = 'LR' | 'TB';

const NODE_DIAMETER = 64;
const LABEL_GAP = 8;
const NODE_HEIGHT = 100; // 64px icon, 8px label gap, ~16px label and clearance.
const SIDE_PADDING = 12;
const TOP_PADDING = 40;
const BOTTOM_PADDING = 72; // Allow for ECharts' label baseline and rounded font metrics.

export function displayName(node: TopologyNode): string {
  const full = node.label
    .replace(/^[^:]*:/, '')
    .replace(/\.v\d+.*$/, '')
    .replace(/[{}]/g, '');
  // Truncated names get an ellipsis so distinct classes never look identical.
  const name = full.length > 28 ? `${full.slice(0, 27)}…` : full;
  const capped = name.replace(/^./, (character) => character.toUpperCase());
  return node.id.startsWith('log:') && !/\s+Log$/i.test(capped) ? `${capped} Log` : capped;
}

export function displayCount(node: TopologyNode): string {
  const highest = Math.max(0, ...node.queries.map((query) => query.count));
  return node.queries.length > 1 ? `${highest}/${node.count}` : String(node.count);
}

function characterWidth(character: string): number {
  if (/[WM@#%]/.test(character)) return 11;
  return /[il.,:;|!]/.test(character) ? 4 : 7.5;
}

// ECharts draws labels in fixed screen pixels. Approximate the 12px font width
// so short labels take little space while long class names get enough room.
function textWidth(text: string): number {
  return Array.from(text).reduce((width, character) => width + characterWidth(character), 0);
}

export function nodeLabelWidth(node: TopologyNode): number {
  return Math.max(
    NODE_DIAMETER,
    textWidth(displayName(node)) +
      textWidth(displayCount(node)) +
      16 +
      (node.queries.length > 1 && !node.unavailableReason ? 12 : 0),
  );
}

export function routeSegmentId(edgeId: string, index: number): string {
  return `${edgeId}:segment:${index}`;
}

export interface RoutedLayout {
  positions: Map<string, { x: number; y: number }>;
  /** Dagre's edge boundary points and bends, in source-to-target order. */
  routes: Map<string, Array<{ x: number; y: number }>>;
}

/** Dagre ranks directed nodes and routes links around their labels. */
export function layoutTopologyWithRoutes(graph: TopologyGraph, direction: LayoutDirection): RoutedLayout {
  const layout = new dagre.graphlib.Graph({ multigraph: true });
  // Keep ranks compact while leaving room for symbols, labels and edge routing.
  layout.setGraph({ rankdir: direction, nodesep: LABEL_GAP + 4, ranksep: 16 });
  layout.setDefaultEdgeLabel(() => ({}));
  // Sorting prevents unrelated server ordering changes from reshuffling the layout.
  for (const node of graph.nodes.toSorted((a, b) => a.id.localeCompare(b.id))) {
    layout.setNode(node.id, {
      width: nodeLabelWidth(node),
      height: NODE_HEIGHT,
    });
  }
  for (const edge of graph.edges.toSorted((a, b) => a.id.localeCompare(b.id))) {
    if (layout.hasNode(edge.source) && layout.hasNode(edge.target)) {
      layout.setEdge(edge.source, edge.target, {}, edge.id);
    }
  }
  if (!graph.nodes.length) return { positions: new Map(), routes: new Map() };
  dagre.layout(layout);
  // Dagre returns node centres in positive coordinates. Shift their minimum
  // to zero; the existing renderer centres the resulting span in the viewport.
  const nodes = graph.nodes.map((node) => ({
    id: node.id,
    ...layout.node(node.id),
  }));
  const minX = Math.min(...nodes.map(({ x }) => x));
  const minY = Math.min(...nodes.map(({ y }) => y));
  const positions = new Map(nodes.map(({ id, x, y }) => [id, { x: x - minX, y: y - minY }]));
  const routes = new Map<string, Array<{ x: number; y: number }>>();
  for (const edge of graph.edges) {
    if (layout.hasEdge(edge.source, edge.target, edge.id)) {
      routes.set(
        edge.id,
        layout.edge(edge.source, edge.target, edge.id).points.map(({ x, y }) => ({ x: x - minX, y: y - minY })),
      );
    }
  }
  return { positions, routes };
}

type Position = { x: number; y: number };

/**
 * Re-anchor Dagre's bend points onto nodes the user has dragged, stretching
 * each route linearly between its moved endpoints.
 */
export function interpolateRoutes(
  graph: TopologyGraph,
  layout: RoutedLayout,
  moved: ReadonlyMap<string, Position>,
): Map<string, Position[]> {
  const edges = byId(graph.edges);
  return new Map(
    Array.from(layout.routes, ([id, points]) => {
      const edge = edges.get(id);
      const start = edge && layout.positions.get(edge.source);
      const end = edge && layout.positions.get(edge.target);
      const startMoved = edge && moved.get(edge.source);
      const endMoved = edge && moved.get(edge.target);
      return [
        id,
        points.map((point, index) => {
          const t = points.length < 2 ? 0.5 : index / (points.length - 1);
          return {
            x:
              point.x +
              (1 - t) * ((startMoved?.x ?? start?.x ?? 0) - (start?.x ?? 0)) +
              t * ((endMoved?.x ?? end?.x ?? 0) - (end?.x ?? 0)),
            y:
              point.y +
              (1 - t) * ((startMoved?.y ?? start?.y ?? 0) - (start?.y ?? 0)) +
              t * ((endMoved?.y ?? end?.y ?? 0) - (end?.y ?? 0)),
          };
        }),
      ];
    }),
  );
}

/** Map each routed edge segment id back to its edge, for click handling. */
export function routeSegments(
  graph: TopologyGraph,
  routes: ReadonlyMap<string, readonly Position[]>,
): Map<string, TopologyEdge> {
  const result = new Map<string, TopologyEdge>();
  for (const edge of graph.edges) {
    const count = Math.max(1, (routes.get(edge.id)?.length ?? 2) - 1);
    for (let index = 0; index < count; index++) {
      result.set(routeSegmentId(edge.id, index), edge);
    }
  }
  return result;
}

function bounds(points: Iterable<Position>): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const { x, y } of points) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return minX === Infinity ? { minX: 0, maxX: 0, minY: 0, maxY: 0 } : { minX, maxX, minY, maxY };
}

/** Span of node centers (symbols and labels have their own pixel dimensions). */
export function topologySpan(positions: ReadonlyMap<string, Position>): {
  width: number;
  height: number;
} {
  const { minX, maxX, minY, maxY } = bounds(positions.values());
  return { width: maxX - minX, height: maxY - minY };
}

/** Minimum chart size to keep ECharts' fixed-pixel symbols and labels apart. */
export function topologyCanvasSize(
  graph: TopologyGraph,
  positions: ReadonlyMap<string, { x: number; y: number }>,
  currentPositions: ReadonlyMap<string, { x: number; y: number }> = positions,
  zoom = 1,
  routes: Iterable<readonly Position[]> = [],
): { width: number; height: number } {
  const routePoints = Array.from(routes).flat();
  const initial = bounds([...positions.values(), ...routePoints]);
  const centerX = (initial.minX + initial.maxX) / 2;
  const centerY = (initial.minY + initial.maxY) / 2;
  const current = bounds([
    ...Array.from(positions, ([id, position]) => currentPositions.get(id) ?? position),
    ...routePoints,
  ]);
  const extentX = Math.max(centerX - current.minX, current.maxX - centerX);
  const extentY = Math.max(centerY - current.minY, current.maxY - centerY);
  const nodeScale = zoom; // Match topologyOption's nodeScaleRatio: 1.
  const largestLabel = Math.max(NODE_DIAMETER, ...graph.nodes.map(nodeLabelWidth));
  return {
    width: Math.ceil(Math.max(120, 2 * extentX * zoom + (largestLabel + 2 * SIDE_PADDING) * nodeScale)),
    height: Math.ceil(Math.max(120, 2 * extentY * zoom + (TOP_PADDING + BOTTOM_PADDING) * nodeScale)),
  };
}
