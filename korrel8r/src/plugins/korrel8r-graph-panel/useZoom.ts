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

import type { ECharts } from 'echarts/core';
import { useCallback, useLayoutEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';

import { topologyLabelMetrics, TOPOLOGY_SERIES_ID, ZOOM_LIMITS } from './topologyOption';

/**
 * ECharts' own roam/zoom stays the source of truth; this hook only tracks it
 * and keeps label metrics in step with the current fit and zoom.
 */
export function useZoom(options: { chart: MutableRefObject<ECharts | undefined>; fitScale: number }): {
  /** The live zoom, read on demand so it never retriggers rendering. */
  getZoom: () => number;
  updateZoom: (next: number, resetCenter?: boolean, instance?: ECharts) => void;
  zoom: (factor: number) => void;
  resetZoom: () => void;
} {
  const { chart, fitScale } = options;
  const zoomRef = useRef(1);
  const fitScaleRef = useRef(fitScale);
  useLayoutEffect(() => {
    fitScaleRef.current = fitScale;
  }, [fitScale]);
  // The chart may already have received an option built with the previous
  // zoom; updateZoom rewrites the live series zoom, not just the mirror.
  const updateZoom = useCallback(
    (next: number, resetCenter = false, instance?: ECharts) => {
      zoomRef.current = next;
      const target = instance ?? chart.current;
      // Match the live series by id, not by type: robust if the option ever
      // grows more series.
      target?.setOption({
        series: [
          {
            id: TOPOLOGY_SERIES_ID,
            zoom: next,
            ...(resetCenter ? { center: null } : {}),
            label: topologyLabelMetrics(fitScaleRef.current, next),
          },
        ],
      });
    },
    [chart],
  );
  // Stable identities: consumers keep them in effect dependency arrays.
  const zoom = useCallback(
    (factor: number) => updateZoom(Math.max(ZOOM_LIMITS.min, Math.min(ZOOM_LIMITS.max, zoomRef.current * factor))),
    [updateZoom],
  );
  const resetZoom = useCallback(() => updateZoom(1, true), [updateZoom]);
  const getZoom = useCallback(() => zoomRef.current, []);
  return { getZoom, updateZoom, zoom, resetZoom };
}
