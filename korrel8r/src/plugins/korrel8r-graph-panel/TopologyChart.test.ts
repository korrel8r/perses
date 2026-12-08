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

import type { Theme } from '@mui/material';
import { init, use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';

import { TopologyChart } from './TopologyChart';
import { layoutTopology, topologyCanvasSize, topologySpan } from './topologyLayout';
import { topologyOption } from './topologyOption';
import type { TopologyGraph } from './toTopologyGraph';

void TopologyChart; // importing registers the graph series

test('real ECharts retains edge callback names and renders parallel links', () => {
  use([SVGRenderer]);
  const graph: TopologyGraph = {
    nodes: ['a', 'b'].map((id) => ({
      id,
      label: id,
      count: 1,
      isStart: false,
      isGoal: false,
      queries: [],
    })),
    edges: [
      { id: 'first', source: 'a', target: 'b', ruleNames: ['rule'] },
      { id: 'second', source: 'a', target: 'b', ruleNames: [] },
    ],
  };
  const positions = layoutTopology(graph, 'TB');
  const palette = {
    text: { primary: '#222', secondary: '#888', disabled: '#aaa' },
    background: { paper: '#fff' },
    primary: { main: '#00f', contrastText: '#fff' },
  } as Theme['palette'];
  const chart = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 400,
    height: 400,
  });
  try {
    chart.setOption(topologyOption(graph, positions, 1, 1, palette));
    const model = (
      chart as unknown as {
        getModel: () => { getSeriesByIndex: (index: number) => unknown };
      }
    )
      .getModel()
      .getSeriesByIndex(0) as {
      getGraph: () => {
        edgeData: { count: () => number; getName: (index: number) => string };
        getEdgeByIndex: (index: number) => {
          getVisual: (name: string) => string;
        };
      };
    };
    const edgeData = model.getGraph().edgeData;
    expect(edgeData.count()).toBe(2);
    expect(Array.from({ length: edgeData.count() }, (_, i) => edgeData.getName(i))).toEqual(['first', 'second']);
    for (let i = 0; i < edgeData.count(); i++) {
      expect(model.getGraph().getEdgeByIndex(i).getVisual('toSymbol')).toBe('arrow');
    }
    expect(chart.renderToSVGString()).toContain('<path');
  } finally {
    chart.dispose();
  }
});

test('registers the graph series on the same ECharts core that renders it', () => {
  use([SVGRenderer]);
  const chart = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 320,
    height: 200,
  });
  try {
    chart.setOption({
      series: [
        {
          type: 'graph',
          layout: 'none',
          roam: true,
          data: [
            { id: 'a', name: 'Pod', x: 0, y: 0, symbolSize: 40 },
            { id: 'b', name: 'Log', x: 100, y: 0, symbolSize: 40 },
          ],
          links: [{ source: 'a', target: 'b' }],
          label: { show: true },
        },
      ],
    });
    const roam = vi.fn();
    chart.on('graphroam', roam);
    chart.dispatchAction({ type: 'graphRoam', seriesIndex: 0, dx: 1, dy: 0 });
    expect(roam).toHaveBeenCalledWith(expect.objectContaining({ dx: 1, dy: 0 }));
    const svg = chart.renderToSVGString();
    expect(svg).toContain('Pod');
    expect(svg).toContain('Log');
    expect(svg).toContain('<path');
  } finally {
    chart.dispose();
  }
});

test('fits a layered graph to a small viewport without clipping the last label', () => {
  use([SVGRenderer]);
  const graph: TopologyGraph = {
    nodes: ['First', 'Middle', 'Last'].map((id) => ({
      id,
      label: id,
      count: 1,
      isStart: false,
      isGoal: false,
      queries: [],
    })),
    edges: [
      { id: 'first-middle', source: 'First', target: 'Middle', ruleNames: [] },
      { id: 'middle-last', source: 'Middle', target: 'Last', ruleNames: [] },
    ],
  };
  const positions = layoutTopology(graph, 'TB');
  const natural = topologyCanvasSize(graph, positions);
  const fit = Math.min(1, 100 / natural.width, 80 / natural.height);
  const span = topologySpan(positions);
  const chart = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    width: 100,
    height: 80,
  });
  try {
    chart.setOption({
      series: [
        {
          type: 'graph',
          layout: 'none',
          left: 'center',
          top: 'center',
          width: Math.max(2, span.width) * fit,
          height: Math.max(2, span.height) * fit,
          data: graph.nodes.map(({ id }) =>
            Object.assign({ id, name: id }, positions.get(id), { symbolSize: 64 * fit }),
          ),
          label: {
            show: true,
            position: 'bottom',
            distance: Math.round(fit),
            fontSize: Math.max(1, Math.round(12 * fit)),
          },
        },
      ],
    });
    const svg = chart.renderToSVGString();
    const last = svg.match(/transform="translate\([^ ]+ ([^)]+)\)"[^>]*>Last<\/text>/);
    expect(last).not.toBeNull();
    expect(Number(last![1])).toBeLessThan(76);
    const circle = svg.match(/matrix\(([^,]+),0,0,([^,]+),/);
    expect(Number(circle?.[1])).toBeLessThan(32);
    expect(circle?.[1]).toBe(circle?.[2]);
  } finally {
    chart.dispose();
  }
});

test.each(['LR', 'TB'] as const)('keeps %s labels and circular symbols inside the padded canvas', (direction) => {
  use([SVGRenderer]);
  const graph: TopologyGraph = {
    nodes: ['First', 'Second', 'Last'].map((id, index) => ({
      id,
      label: id,
      count: 1,
      isStart: index === 0,
      isGoal: false,
      queries: [],
    })),
    edges: [
      {
        id: 'first-second',
        source: 'First',
        target: 'Second',
        ruleNames: [],
      },
      { id: 'second-last', source: 'Second', target: 'Last', ruleNames: [] },
    ],
  };
  const positions = layoutTopology(graph, direction);
  const size = topologyCanvasSize(graph, positions);
  const span = topologySpan(positions);
  const chart = init(null, undefined, {
    renderer: 'svg',
    ssr: true,
    ...size,
  });
  try {
    chart.setOption({
      series: [
        {
          type: 'graph',
          layout: 'none',
          left: 'center',
          top: 'center',
          width: Math.max(2, span.width),
          height: Math.max(2, span.height),
          data: graph.nodes.map(({ id }) => ({
            id,
            name: id,
            ...positions.get(id),
            symbolSize: 64,
          })),
          links: graph.edges,
          label: { show: true, position: 'bottom' },
        },
      ],
    });
    const svg = chart.renderToSVGString();
    const labels = Array.from(
      svg.matchAll(/transform="translate\(([^ ]+) ([^)]+)\)"[^>]*>(First|Second|Last)<\/text>/g),
    );
    expect(labels).toHaveLength(3);
    labels.forEach((match) => {
      expect(Number(match[1])).toBeGreaterThan(0);
      expect(Number(match[1])).toBeLessThan(size.width);
      expect(Number(match[2])).toBeGreaterThan(0);
      expect(Number(match[2])).toBeLessThan(size.height - 12);
    });
    // ECharts must not stretch circles into ellipses when the graph is flat.
    const circle = svg.match(/matrix\(([^,]+),0,0,([^,]+),/);
    expect(circle?.[1]).toBe(circle?.[2]);
  } finally {
    chart.dispose();
  }
});
