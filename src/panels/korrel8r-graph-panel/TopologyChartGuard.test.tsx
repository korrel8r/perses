// The chart instance is irrelevant here; only the DOM guard is under test.
jest.mock("echarts/core", () => ({
  use: jest.fn(),
  init: () => ({
    on: jest.fn(),
    getZr: () => ({ on: jest.fn() }),
    setOption: jest.fn(),
    dispose: jest.fn(),
  }),
}));

import type { EChartsCoreOption } from "echarts/core";
import { fireEvent, render } from "@testing-library/react";
import type { MutableRefObject } from "react";
import { TopologyChart } from "./TopologyChart";

function renderChart(): HTMLElement {
  const { container } = render(
    <TopologyChart
      option={{} as EChartsCoreOption}
      chart={{ current: undefined } as MutableRefObject<ECharts | undefined>}
      onClick={jest.fn()}
      onContextMenu={jest.fn()}
      onRoam={jest.fn()}
      onNodeMoved={jest.fn()}
    />,
  );
  return container.firstElementChild as HTMLElement;
}

// Import type after the mock so TypeScript still sees the real type.
type ECharts = ReturnType<typeof import("echarts/core").init>;

test("non-left mousedowns inside the chart never reach ZRender", () => {
  const div = renderChart();
  const buttons: number[] = [];
  div.addEventListener("mousedown", (event) =>
    buttons.push((event as MouseEvent).button),
  );

  // ZRender's Draggable starts a drag on mousedown of any button; the guard
  // must stop right and middle presses inside the chart before ZRender.
  fireEvent.mouseDown(div, { button: 2 });
  fireEvent.mouseDown(div, { button: 1 });
  expect(buttons).toEqual([]);
  // Left presses pass through untouched.
  fireEvent.mouseDown(div, { button: 0 });
  expect(buttons).toEqual([0]);
});

test("non-left mousedowns outside the chart are untouched", () => {
  renderChart();
  const outside = document.body;
  const seen: number[] = [];
  outside.addEventListener("mousedown", (event) =>
    seen.push((event as MouseEvent).button),
  );
  fireEvent.mouseDown(document.body, { button: 2 });
  expect(seen).toEqual([2]);
});
