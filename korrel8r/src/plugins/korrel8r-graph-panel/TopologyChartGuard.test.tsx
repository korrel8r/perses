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

// The chart instance is irrelevant here; only the DOM guard is under test.
vi.mock('echarts/core', () => ({
  use: vi.fn(),
  init: (): object => ({
    on: vi.fn(),
    getZr: (): object => ({ on: vi.fn() }),
    setOption: vi.fn(),
    dispose: vi.fn(),
  }),
}));

import { fireEvent, render } from '@testing-library/react';
import type { EChartsCoreOption } from 'echarts/core';

import { TopologyChart } from './TopologyChart';

function renderChart(): HTMLElement {
  const { container } = render(
    <TopologyChart
      option={{} as EChartsCoreOption}
      onInstance={vi.fn()}
      onClick={vi.fn()}
      onContextMenu={vi.fn()}
      onRoam={vi.fn()}
      onNodeMoved={vi.fn()}
    />,
  );
  return container.firstElementChild as HTMLElement;
}

test('non-left mousedowns inside the chart never reach ZRender', () => {
  const div = renderChart();
  const buttons: number[] = [];
  div.addEventListener('mousedown', (event) => buttons.push((event as MouseEvent).button));

  // ZRender's Draggable starts a drag on mousedown of any button; the guard
  // must stop right and middle presses inside the chart before ZRender.
  fireEvent.mouseDown(div, { button: 2 });
  fireEvent.mouseDown(div, { button: 1 });
  expect(buttons).toEqual([]);
  // Left presses pass through untouched.
  fireEvent.mouseDown(div, { button: 0 });
  expect(buttons).toEqual([0]);
});

test('non-left mousedowns outside the chart are untouched', () => {
  renderChart();
  const outside = document.body;
  const seen: number[] = [];
  outside.addEventListener('mousedown', (event) => seen.push((event as MouseEvent).button));
  fireEvent.mouseDown(document.body, { button: 2 });
  expect(seen).toEqual([2]);
});
