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

import { GraphChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { init, use as registerEChartsComponents } from 'echarts/core';
import type { ECharts, EChartsCoreOption } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactElement } from 'react';

// Perses EChart does not register GraphChart, forward graphroam payloads or
// observe container resizes. Keep this small adapter so graph registration and
// initialization use the same ECharts core in a federated host.
registerEChartsComponents([GraphChart, TooltipComponent, CanvasRenderer]);

interface GraphTarget {
  type?: string;
  draggable?: boolean | 'horizontal' | 'vertical';
  x?: number;
  y?: number;
  parent?: GraphTarget;
}

export interface GraphEvent {
  dataType?: string;
  name?: string;
  event?: {
    event?: { clientX?: number; clientY?: number; preventDefault: () => void };
    target?: GraphTarget;
  };
}

/** Follow ZRender's captured drag, including mouse release outside the canvas. */
export function listenForNodeDrags(
  instance: ECharts,
  onMoved: (name: string, position: { x: number; y: number }) => void,
): void {
  let draggedNode: string | undefined;
  instance.on('mousedown', (event) => {
    // Only the left button drags; a right-press opens the context menu.
    const button = (event.event as { button?: number } | undefined)?.button;
    draggedNode = event.dataType === 'node' && (button ?? 0) === 0 ? event.name : undefined;
  });
  instance.getZr().on('dragend', (event) => {
    // ZRender drags the child image/path. ECharts stores the position on
    // its parent Symbol group; the child's x/y remain at (0, 0).
    const target = event.target as GraphTarget | undefined;
    const group = target?.draggable ? target.parent : target;
    if (draggedNode && group && Number.isFinite(group.x) && Number.isFinite(group.y)) {
      onMoved(draggedNode, { x: group.x!, y: group.y! });
    }
    draggedNode = undefined;
  });
}

export function TopologyChart({
  option,
  onInstance,
  onClick,
  onContextMenu,
  onRoam,
  onNodeMoved,
}: {
  option: EChartsCoreOption;
  /** Receives the live chart instance when created, and undefined when disposed. */
  onInstance: (instance: ECharts | undefined) => void;
  onClick: (event: GraphEvent) => void;
  onContextMenu: (event: GraphEvent) => void;
  onRoam: (instance: ECharts, event?: { dx?: number; dy?: number }) => void;
  onNodeMoved: (name: string, position: { x: number; y: number }) => void;
}): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<ECharts | undefined>(undefined);
  const events = useRef({ onInstance, onClick, onContextMenu, onRoam, onNodeMoved });
  // Sync after commit, not during render: a concurrent-mode render may be
  // discarded, and only committed handlers should reach the chart.
  useLayoutEffect(() => {
    events.current = { onInstance, onClick, onContextMenu, onRoam, onNodeMoved };
  });

  useLayoutEffect(() => {
    if (!container.current) return;
    const instance = init(container.current);
    instanceRef.current = instance;
    events.current.onInstance(instance);
    // ZRender's Draggable starts a drag on mousedown of any button. A
    // right-press that opens the context menu would leave that drag armed:
    // once the menu closes, the next mousemove over the canvas drifts the
    // node and the eventual mouseup commits the move. Stop non-left
    // mousedowns from reaching ZRender; the contextmenu event is separate
    // and still opens the menu.
    const stopNonLeftMousedown = (event: MouseEvent): void => {
      if (event.button !== 0 && container.current?.contains(event.target as Node)) event.stopPropagation();
    };
    window.addEventListener('mousedown', stopNonLeftMousedown, true);
    instance.on('click', (event) => events.current.onClick(event));
    instance.on('contextmenu', (event) => events.current.onContextMenu(event));
    instance.on('graphroam', (event) => events.current.onRoam(instance, event as { dx?: number; dy?: number }));
    // ECharts mouseup loses its node target outside the canvas; ZRender dragend
    // retains it through pointer capture.
    listenForNodeDrags(instance, (name, position) => events.current.onNodeMoved(name, position));
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => instance.resize());
    observer?.observe(container.current);
    return (): void => {
      window.removeEventListener('mousedown', stopNonLeftMousedown, true);
      observer?.disconnect();
      instance.dispose();
      instanceRef.current = undefined;
      events.current.onInstance(undefined);
    };
  }, []);

  useEffect(() => {
    instanceRef.current?.setOption(option, true);
  }, [option]);

  return <div ref={container} style={{ width: '100%', height: '100%' }} />;
}
