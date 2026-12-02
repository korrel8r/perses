import type { ECharts } from "echarts/core";
import { useCallback, useRef, useState } from "react";
import type { MutableRefObject } from "react";
import { topologyLabelMetrics, TOPOLOGY_SERIES_ID } from "./topologyOption";

/**
 * ECharts' own roam/zoom stays the source of truth; this hook only mirrors it
 * into React state (which sizes the scroll surface) and keeps label metrics
 * in step with the current fit and zoom.
 */
export function useZoom(options: {
  chart: MutableRefObject<ECharts | undefined>;
  fitScale: number;
}): {
  zoomLevel: number;
  zoomRef: MutableRefObject<number>;
  updateZoom: (next: number, resetCenter?: boolean, instance?: ECharts) => void;
  zoom: (factor: number) => void;
  resetZoom: () => void;
} {
  const { chart, fitScale } = options;
  const zoomRef = useRef(1);
  const fitScaleRef = useRef(fitScale);
  fitScaleRef.current = fitScale;
  const [zoomLevel, setZoomLevel] = useState(1);
  // The chart may already have received an option built with the previous
  // zoom; updateZoom rewrites the live series zoom, not just the mirror.
  const updateZoom = useCallback(
    (next: number, resetCenter = false, instance = chart.current) => {
      zoomRef.current = next;
      // Match the live series by id, not by type: robust if the option ever
      // grows more series.
      instance?.setOption({
        series: [
          {
            id: TOPOLOGY_SERIES_ID,
            zoom: next,
            ...(resetCenter ? { center: null } : {}),
            label: topologyLabelMetrics(fitScaleRef.current, next),
          },
        ],
      });
      setZoomLevel(next);
    },
    [chart],
  );
  // Stable identities: consumers keep them in effect dependency arrays.
  const zoom = useCallback(
    (factor: number) =>
      updateZoom(Math.max(0.2, Math.min(5, zoomRef.current * factor))),
    [updateZoom],
  );
  const resetZoom = useCallback(() => updateZoom(1, true), [updateZoom]);
  return { zoomLevel, zoomRef, updateZoom, zoom, resetZoom };
}
