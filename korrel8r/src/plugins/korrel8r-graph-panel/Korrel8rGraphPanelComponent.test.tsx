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

import { useDatasourceStore, useTimeRange } from '@perses-dev/plugin-system';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Mock } from 'vitest';

import { Korrel8rHTTPError } from '../korrel8r-datasource/korrel8r-datasource-types';
import { Korrel8rGraphPanelComponent } from './Korrel8rGraphPanelComponent';

// ECharts needs a real canvas; panel tests exercise data flow, not chart rendering.
const mockSetOption = vi.fn();
vi.mock('./TopologyChart', () => ({
  TopologyChart: ({ onInstance }: { onInstance: (instance: unknown) => void }): ReactElement => {
    onInstance({ setOption: mockSetOption });
    return <div />;
  },
}));

vi.mock('@perses-dev/plugin-system', () => ({
  useDatasourceStore: vi.fn(),
  useTimeRange: vi.fn(),
}));

const graphNeighbors = vi.fn();
const graphGoals = vi.fn();
const getDatasourceClient = vi.fn();

beforeEach(() => {
  graphNeighbors.mockReset();
  graphGoals.mockReset();
  mockSetOption.mockClear();
  getDatasourceClient.mockReset().mockResolvedValue({ graphNeighbors, graphGoals });
  (useDatasourceStore as Mock).mockReturnValue({ getDatasourceClient });
  (useTimeRange as Mock).mockReturnValue({
    absoluteTimeRange: {
      start: new Date('2025-01-01T00:00:00Z'),
      end: new Date('2025-01-01T01:00:00Z'),
    },
  });
});

function showPanel(
  spec: {
    startQuery?: string;
    depth?: number;
    limit?: number;
    datasourceName?: string;
    mode?: 'neighbors' | 'goals';
    goals?: string;
  },
  contentDimensions?: { width: number; height: number },
): RenderResult {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent spec={spec} queryResults={[]} contentDimensions={contentDimensions} />
    </QueryClientProvider>,
  );
}

test('waits for a query before requesting a graph', () => {
  showPanel({ depth: 1 });
  expect(screen.getByRole('status')).toHaveTextContent('Set a Korrel8r query');
  expect(getDatasourceClient).not.toHaveBeenCalled();
});

test('does not request a graph for malformed queries', () => {
  for (const startQuery of ['mock', 'mock:foo', 'mock::x', 'mock:foo:', ':foo:x', 'mock: foo:x']) {
    const panel = showPanel({ startQuery });
    expect(screen.getByRole('status')).toHaveTextContent('domain:class:selector');
    expect(getDatasourceClient).not.toHaveBeenCalled();
    expect(graphNeighbors).not.toHaveBeenCalled();
    expect(graphGoals).not.toHaveBeenCalled();
    panel.unmount();
  }
});

test('does not request goals for a malformed start query', () => {
  showPanel({ startQuery: 'mock:foo', mode: 'goals', goals: 'mock:bar' });
  expect(screen.getByRole('status')).toHaveTextContent('domain:class:selector');
  expect(getDatasourceClient).not.toHaveBeenCalled();
});

test('shows progress while the first graph request is pending', async () => {
  let resolveGraph!: (graph: { nodes: []; edges: [] }) => void;
  graphNeighbors.mockReturnValue(
    new Promise((resolve) => {
      resolveGraph = resolve;
    }),
  );
  showPanel({ startQuery: 'mock:foo:x' });
  expect(screen.getByRole('status')).toHaveTextContent('Loading graph');
  expect(screen.getByRole('progressbar')).toBeInTheDocument();
  await waitFor(() => expect(graphNeighbors).toHaveBeenCalledTimes(1));

  await act(async () => resolveGraph({ nodes: [], edges: [] }));
  await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
});

test('shows progress while refreshing an existing graph', async () => {
  let resolveRefresh!: (graph: { nodes: []; edges: [] }) => void;
  graphNeighbors.mockResolvedValueOnce({ nodes: [], edges: [] }).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveRefresh = resolve;
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent spec={{ startQuery: 'mock:foo:x' }} queryResults={[]} />
    </QueryClientProvider>,
  );
  await screen.findByText('Graph is empty.');
  act(() => {
    void client.invalidateQueries({ queryKey: ['query', 'Korrel8rGraphPanel'] });
  });
  // The old graph is replaced by the loading placeholder until the new
  // result arrives.
  expect(await screen.findByRole('progressbar')).toBeInTheDocument();
  expect(screen.queryByText('Graph is empty.')).not.toBeInTheDocument();
  await act(async () => resolveRefresh({ nodes: [], edges: [] }));
  await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  expect(screen.getByText('Graph is empty.')).toBeInTheDocument();
});

test('replaces the graph with the error when a refresh fails', async () => {
  graphNeighbors
    .mockResolvedValueOnce({
      nodes: [{ class: 'mock:foo', count: 1 }],
      edges: [],
    })
    .mockRejectedValueOnce(new Error('Network unavailable'));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent spec={{ startQuery: 'mock:foo:x' }} queryResults={[]} />
    </QueryClientProvider>,
  );
  await screen.findByRole('img', { name: /1 nodes and 0 edges/ });
  await act(async () => {
    await client.invalidateQueries({ queryKey: ['query', 'Korrel8rGraphPanel'] });
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('Korrel8r graph request failed');
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('fetches neighbors in the dashboard time range', async () => {
  const graph = {
    nodes: [{ class: 'mock:foo', count: 1 }],
    edges: [],
  };
  graphNeighbors.mockResolvedValue(graph);
  showPanel({ startQuery: ' mock:foo:x ', depth: 2, datasourceName: 'local' });

  expect(await screen.findByRole('img', { name: /1 nodes and 0 edges/ })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Zoom In' })).toBeInTheDocument();
  expect(getDatasourceClient).toHaveBeenCalledWith({
    kind: 'Korrel8rDatasource',
    name: 'local',
  });
  expect(graphNeighbors).toHaveBeenCalledWith(
    {
      queries: ['mock:foo:x'],
      constraint: {
        start: '2025-01-01T00:00:00.000Z',
        end: '2025-01-01T01:00:00.000Z',
      },
    },
    2,
    expect.any(AbortSignal),
  );
  expect(graphGoals).not.toHaveBeenCalled();
});

test('preserves the topology view when the panel rerenders without new data', async () => {
  const graph = { nodes: [{ class: 'mock:foo', count: 1 }], edges: [] };
  graphNeighbors.mockResolvedValue(graph);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const panel = (height: number): ReactElement => (
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent
        spec={{ startQuery: 'mock:foo:x' }}
        queryResults={[]}
        contentDimensions={{ width: 300, height }}
      />
    </QueryClientProvider>
  );
  const { rerender } = render(panel(180));
  await screen.findByRole('img');
  fireEvent.click(screen.getByRole('button', { name: 'Zoom In' }));
  expect(mockSetOption).toHaveBeenLastCalledWith({
    series: [expect.objectContaining({ id: 'korrel8r-topology', zoom: 1.25 })],
  });
  rerender(panel(200));
  fireEvent.click(screen.getByRole('button', { name: 'Zoom In' }));
  expect(mockSetOption).toHaveBeenLastCalledWith({
    series: [expect.objectContaining({ id: 'korrel8r-topology', zoom: 1.5625 })],
  });
});

test('fits the graph within Perses panel dimensions', async () => {
  graphNeighbors.mockResolvedValue({
    nodes: [{ class: 'mock:foo', count: 1 }],
    edges: [],
  });
  showPanel({ startQuery: 'mock:foo:x' }, { width: 260, height: 180 });
  const graph = await screen.findByRole('img');
  expect(graph.parentElement?.parentElement?.parentElement).toHaveStyle({
    height: '180px',
    width: '100%',
  });
});

test('requests a goal-directed graph with multiple goal classes', async () => {
  const graph = {
    nodes: [
      { class: 'mock:foo', count: 1 },
      { class: 'mock:bar', count: 1 },
    ],
    edges: [{ start: 'mock:foo', goal: 'mock:bar' }],
  };
  graphGoals.mockResolvedValue(graph);
  showPanel({
    mode: 'goals',
    startQuery: 'mock:foo:x',
    goals: 'mock:bar, mock:baz\nmock:qux',
  });

  expect(await screen.findByRole('img', { name: /2 nodes and 1 edges/ })).toBeInTheDocument();
  expect(graphGoals).toHaveBeenCalledWith(
    {
      queries: ['mock:foo:x'],
      constraint: {
        start: '2025-01-01T00:00:00.000Z',
        end: '2025-01-01T01:00:00.000Z',
      },
    },
    ['mock:bar', 'mock:baz', 'mock:qux'],
    expect.any(AbortSignal),
  );
  expect(graphNeighbors).not.toHaveBeenCalled();
});

test('applies an optional result limit and defaults an unset depth to 2', async () => {
  graphNeighbors.mockResolvedValue({ nodes: [], edges: [] });
  showPanel({ startQuery: 'mock:foo:x', limit: 25 });
  await screen.findByText('Graph is empty.');
  expect(graphNeighbors).toHaveBeenCalledWith(
    {
      queries: ['mock:foo:x'],
      constraint: {
        start: '2025-01-01T00:00:00.000Z',
        end: '2025-01-01T01:00:00.000Z',
        limit: 25,
      },
    },
    2, // Older saved panels without depth also use the required default.
    expect.any(AbortSignal),
  );
});

test('requests depth 0 to show only the start query results', async () => {
  // Korrel8r omits empty lists, so a single-node graph has no "edges" field.
  graphNeighbors.mockResolvedValue({
    nodes: [{ class: 'mock:foo', count: 1 }],
  });
  showPanel({ startQuery: 'mock:foo:x', depth: 0 });
  expect(await screen.findByRole('img', { name: /1 nodes and 0 edges/ })).toBeInTheDocument();
  expect(graphNeighbors).toHaveBeenCalledWith(expect.anything(), 0, expect.any(AbortSignal));
});

test('refetches neighbors when depth changes from 0 to 3', async () => {
  graphNeighbors.mockResolvedValueOnce({ nodes: [{ class: 'mock:foo', count: 1 }] }).mockResolvedValueOnce({
    nodes: [
      { class: 'mock:foo', count: 1 },
      { class: 'mock:bar', count: 1 },
    ],
    edges: [{ start: 'mock:foo', goal: 'mock:bar' }],
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const panel = (depth: number): ReactElement => (
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent spec={{ startQuery: 'mock:foo:x', depth }} queryResults={[]} />
    </QueryClientProvider>
  );
  const { rerender } = render(panel(0));
  expect(await screen.findByRole('img', { name: /1 nodes and 0 edges/ })).toBeInTheDocument();
  rerender(panel(3));
  expect(await screen.findByRole('img', { name: /2 nodes and 1 edges/ })).toBeInTheDocument();
  expect(graphNeighbors.mock.calls.map((call) => call[1])).toEqual([0, 3]);
});

test('ignores goal classes in neighbors mode', async () => {
  graphNeighbors.mockResolvedValue({ nodes: [], edges: [] });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const panel = (goals: string): ReactElement => (
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent spec={{ startQuery: 'mock:foo:x', goals }} queryResults={[]} />
    </QueryClientProvider>
  );
  const { rerender } = render(panel('mock:bar'));
  await screen.findByText('Graph is empty.');

  rerender(panel('mock:baz'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(graphNeighbors).toHaveBeenCalledTimes(1);
});

test('ignores the unused neighbor depth in goals mode', async () => {
  graphGoals.mockResolvedValue({ nodes: [], edges: [] });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const panel = (depth: number): ReactElement => (
    <QueryClientProvider client={client}>
      <Korrel8rGraphPanelComponent
        spec={{
          mode: 'goals',
          startQuery: 'mock:foo:x',
          goals: 'mock:bar',
          depth,
        }}
        queryResults={[]}
      />
    </QueryClientProvider>
  );
  const { rerender } = render(panel(1));
  expect(await screen.findByText('Graph is empty.')).toBeInTheDocument();

  rerender(panel(5));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(graphGoals).toHaveBeenCalledTimes(1);
});

test('renders an empty graph message', async () => {
  graphNeighbors.mockResolvedValue({ nodes: [], edges: [] });
  showPanel({ startQuery: 'mock:foo:x' });
  // <output> is the implicit role="status" live region.
  expect((await screen.findByText('Graph is empty.')).tagName).toBe('OUTPUT');
  expect(screen.getByRole('button', { name: 'Refresh Korrel8r graph' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Refresh Korrel8r graph' }));
  await waitFor(() => expect(graphNeighbors).toHaveBeenCalledTimes(2));
});

test.each([undefined, null])('shows the backend error rather than Empty graph when nodes are %s', async (nodes) => {
  graphNeighbors.mockResolvedValue({
    nodes,
    error: 'private backend details',
  });
  showPanel({ startQuery: 'mock:foo:x' });
  const alert = await screen.findByRole('alert');
  expect(alert.querySelector('p')?.textContent).toBe('private backend details');
  expect(screen.queryByText('Empty graph')).not.toBeInTheDocument();
});

test('waits for goal classes before requesting a goal graph', () => {
  showPanel({ mode: 'goals', startQuery: 'mock:foo:x', goals: '  , \n' });
  expect(screen.getByRole('status')).toHaveTextContent('Set at least one goal class');
  expect(getDatasourceClient).not.toHaveBeenCalled();
});

test('shows the backend error message of an HTTP error', async () => {
  const body = { error: 'Bad request', details: { invalid: ['start'] } };
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    graphNeighbors.mockRejectedValue(new Korrel8rHTTPError(400, 'Bad Request', body));
    showPanel({ startQuery: 'mock:foo:x' });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('HTTP 400 Bad Request');
    expect(alert.querySelector('p')?.textContent).toBe('Bad request');
  } finally {
    consoleError.mockRestore();
  }
});

test('offers refresh for authentication failures', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    graphNeighbors.mockRejectedValueOnce(new Korrel8rHTTPError(401, 'Unauthorized', { error: 'expired' }));
    graphNeighbors.mockResolvedValueOnce({ nodes: [] });
    showPanel({ startQuery: 'mock:foo:x' });
    const alert = await screen.findByRole('alert');
    expect(alert.querySelector('p')?.textContent).toBe('expired');
    expect(alert).toHaveTextContent('token permissions');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Korrel8r graph' }));
    expect(await screen.findByText('Graph is empty.')).toBeInTheDocument();
    expect(graphNeighbors).toHaveBeenCalledTimes(2);
  } finally {
    consoleError.mockRestore();
  }
});

test('explains an OpenShift route 503', async () => {
  const body = '<html><h1>Application is not available</h1></html>';
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    graphNeighbors.mockRejectedValue(new Korrel8rHTTPError(503, 'Service Unavailable', body));
    showPanel({ startQuery: 'mock:foo:x' });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Korrel8r is unavailable (HTTP 503)');
    expect(alert).toHaveTextContent('Check the datasource URL');
  } finally {
    consoleError.mockRestore();
  }
});

test('shows non-HTTP errors', async () => {
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    getDatasourceClient.mockRejectedValue(new Error('No Korrel8r datasource'));
    showPanel({ startQuery: 'mock:foo:x' });
    expect((await screen.findByRole('alert')).querySelector('p')?.textContent).toBe('No Korrel8r datasource');
  } finally {
    consoleError.mockRestore();
  }
});
