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

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useContext } from 'react';

import { TopologyActionsContext } from '../korrel8r/src/plugins/korrel8r-graph-panel/TopologyActionsContext';
import { DemoPanelComponent, Korrel8rGraphPanel } from './Korrel8rGraphPanelDemo';

const node = { id: '<node>', count: 2 };
const edge = { id: 'node->other', ruleNames: ['rule'] };
const query = { query: 'k8s:Pod:{}', count: 2 };

vi.mock('../korrel8r/src/plugins/korrel8r-graph-panel/Korrel8rGraphPanelComponent', () => ({
  Korrel8rGraphPanelComponent: () => {
    const actions = useContext(TopologyActionsContext);
    return (
      <>
        <button onClick={() => actions.onNodeClick?.(node as never)}>Node</button>
        <button onClick={() => actions.onEdgeClick?.(edge as never)}>Edge</button>
        <button onClick={() => actions.onQuerySelect?.(node as never, query as never)}>Query</button>
      </>
    );
  },
}));

// The demo test doesn't exercise editors; avoid loading Perses runtime modules.
vi.mock('../korrel8r/src/plugins/korrel8r-graph-panel/Korrel8rGraphPanelQueryEditor', () => ({
  Korrel8rGraphPanelQueryEditor: () => null,
}));

test('demo replaces only the panel component and shows callback arguments as text', async () => {
  expect(Korrel8rGraphPanel.PanelComponent).toBe(DemoPanelComponent);
  render(<DemoPanelComponent spec={{}} queryResults={[]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Node' }));
  expect(screen.getByRole('dialog').querySelector('pre')?.textContent).toBe(JSON.stringify(node, null, 2));
  expect(screen.getByRole('dialog').querySelector('node')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Edge' }));
  expect(screen.getByRole('dialog').querySelector('pre')?.textContent).toBe(JSON.stringify(edge, null, 2));
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Query' }));
  expect(screen.getByRole('dialog').querySelector('pre')?.textContent).toBe(JSON.stringify({ node, query }, null, 2));
});
