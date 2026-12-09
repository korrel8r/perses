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

import type { TopologyGraph, TopologyNode } from './toTopologyGraph';

type Position = { x: number; y: number };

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

/** Dagre ranks directed nodes, leaving room for their labels. */
export function layoutTopology(graph: TopologyGraph, direction: LayoutDirection): Map<string, Position> {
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
  if (!graph.nodes.length) return new Map();
  dagre.layout(layout);
  // Dagre returns node centres in positive coordinates. Shift their minimum
  // to zero; the existing renderer centres the resulting span in the viewport.
  const nodes = graph.nodes.map((node) => ({
    id: node.id,
    ...layout.node(node.id),
  }));
  const minX = Math.min(...nodes.map(({ x }) => x));
  const minY = Math.min(...nodes.map(({ y }) => y));
  return new Map(nodes.map(({ id, x, y }) => [id, { x: x - minX, y: y - minY }]));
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

/** Natural chart size that keeps ECharts' fixed-pixel symbols and labels apart. */
export function topologyCanvasSize(
  graph: TopologyGraph,
  positions: ReadonlyMap<string, Position>,
): { width: number; height: number } {
  const { width, height } = topologySpan(positions);
  const largestLabel = Math.max(NODE_DIAMETER, ...graph.nodes.map(nodeLabelWidth));
  return {
    width: Math.ceil(Math.max(120, width + largestLabel + 2 * SIDE_PADDING)),
    height: Math.ceil(Math.max(120, height + TOP_PADDING + BOTTOM_PADDING)),
  };
}
