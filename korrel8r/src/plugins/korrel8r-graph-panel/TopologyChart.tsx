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

// Perses EChart does not register GraphChart, forward graphroam events or
// observe container resizes. Keep this small adapter so graph registration and
// initialization use the same ECharts core in a federated host.
registerEChartsComponents([GraphChart, TooltipComponent, CanvasRenderer]);

interface GraphTarget {
  type?: string;
}

export interface GraphEvent {
  dataType?: string;
  name?: string;
  event?: {
    event?: { clientX?: number; clientY?: number; preventDefault: () => void };
    target?: GraphTarget;
  };
}

export function TopologyChart({
  option,
  onInstance,
  onClick,
  onContextMenu,
  onRoam,
}: {
  option: EChartsCoreOption;
  /** Receives the live chart instance when created, and undefined when disposed. */
  onInstance: (instance: ECharts | undefined) => void;
  onClick: (event: GraphEvent) => void;
  onContextMenu: (event: GraphEvent) => void;
  onRoam: (instance: ECharts) => void;
}): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<ECharts | undefined>(undefined);
  const events = useRef({ onInstance, onClick, onContextMenu, onRoam });
  // Sync after commit, not during render: a concurrent-mode render may be
  // discarded, and only committed handlers should reach the chart.
  useLayoutEffect(() => {
    events.current = { onInstance, onClick, onContextMenu, onRoam };
  });

  useLayoutEffect(() => {
    if (!container.current) return;
    const instance = init(container.current);
    instanceRef.current = instance;
    events.current.onInstance(instance);
    instance.on('click', (event) => events.current.onClick(event));
    instance.on('contextmenu', (event) => events.current.onContextMenu(event));
    instance.on('graphroam', () => events.current.onRoam(instance));
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => instance.resize());
    observer?.observe(container.current);
    return (): void => {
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
