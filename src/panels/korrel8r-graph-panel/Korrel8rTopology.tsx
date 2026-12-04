import { Box, useTheme } from "@mui/material";
import type { ECharts } from "echarts/core";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactElement } from "react";
import type {
  TopologyEdge,
  TopologyGraph,
  TopologyNode,
} from "./toTopologyGraph";
import { byId } from "./toTopologyGraph";
import { TopologyActionsContext } from "./TopologyActionsContext";
import { topologyOption } from "./topologyOption";
import {
  interpolateRoutes,
  layoutTopologyWithRoutes,
  routeSegments,
  topologyCanvasSize,
} from "./topologyLayout";
import { useLayoutDirection } from "./useLayoutDirection";
import { useElementSize } from "./useElementSize";
import { useGraphPan } from "./useGraphPan";
import { useZoom } from "./useZoom";
import { TopologyChart } from "./TopologyChart";
import { TopologyToolbar } from "./TopologyToolbar";
import { QueryMenu } from "./QueryMenu";
import type { QueryMenuState } from "./QueryMenu";

export interface TopologyActions {
  onNodeClick?: (node: TopologyNode) => void;
  onEdgeClick?: (edge: TopologyEdge) => void;
  onQuerySelect?: (
    node: TopologyNode,
    query: TopologyNode["queries"][number],
  ) => void;
}

function graphZoom(instance: ECharts): number {
  const series = instance.getOption().series;
  return Array.isArray(series)
    ? ((series[0] as { zoom?: number }).zoom ?? 1)
    : 1;
}

export function Korrel8rTopology({
  graph,
  onNodeClick,
  onEdgeClick,
  onQuerySelect,
  onRefresh,
}: {
  graph: TopologyGraph;
  onRefresh?: () => void;
} & TopologyActions): ReactElement {
  const { palette } = useTheme();
  const actions = useContext(TopologyActionsContext);
  const chart = useRef<ECharts>();
  const fitting = useRef(false);
  const [direction, setDirection] = useLayoutDirection();
  const { panOffset, addPan, resetPan } = useGraphPan();
  const [viewport, viewportSize] = useElementSize<HTMLDivElement>();
  const [moved, setMoved] = useState<
    ReadonlyMap<string, { x: number; y: number }>
  >(() => new Map());
  const [fittedPositions, setFittedPositions] = useState<ReadonlyMap<
    string,
    { x: number; y: number }
  > | null>(null);
  const [menu, setMenu] = useState<QueryMenuState | null>(null);
  const nodes = useMemo(() => byId(graph.nodes), [graph.nodes]);
  const edges = useMemo(() => byId(graph.edges), [graph.edges]);
  const layout = useMemo(
    () => layoutTopologyWithRoutes(graph, direction),
    [graph, direction],
  );
  const positions = layout.positions;
  const segments = useMemo(
    () => routeSegments(graph, layout.routes),
    [graph, layout.routes],
  );
  const routed = useMemo(
    () => interpolateRoutes(graph, layout, moved),
    [graph, layout, moved],
  );
  const displayedPositions = useMemo(
    () => new Map([...positions, ...moved]),
    [positions, moved],
  );
  const fitBase = fittedPositions ?? positions;
  const naturalSize = useMemo(
    () =>
      topologyCanvasSize(
        graph,
        fitBase,
        fitBase,
        1,
        (fittedPositions ? routed : layout.routes).values(),
      ),
    [graph, fitBase, fittedPositions, routed, layout.routes],
  );
  const fitScale =
    viewportSize.width && viewportSize.height
      ? Math.min(
          1,
          viewportSize.width / naturalSize.width,
          viewportSize.height / naturalSize.height,
        )
      : 1;
  const {
    zoomLevel,
    zoomRef,
    updateZoom,
    zoom,
    resetZoom: resetChartZoom,
  } = useZoom({ chart, fitScale });
  const resetZoom = useCallback(() => {
    resetChartZoom();
    resetPan();
  }, [resetChartZoom, resetPan]);
  const canvasSize = useMemo(() => {
    // After fitting, measure subsequent drags from that fitted arrangement,
    // not from the original layout (which may be far away).
    const size = topologyCanvasSize(
      graph,
      fitBase,
      displayedPositions,
      zoomLevel,
      routed.values(),
    );
    // ECharts pans inside its own canvas; useGraphPan grows the scroll
    // surface around the pan so nodes remain reachable after leaving the
    // viewport.
    return {
      width: Math.ceil(
        Math.max(viewportSize.width, size.width * fitScale) +
          2 * Math.abs(panOffset.x),
      ),
      height: Math.ceil(
        Math.max(viewportSize.height, size.height * fitScale) +
          2 * Math.abs(panOffset.y),
      ),
    };
  }, [
    graph,
    fitBase,
    displayedPositions,
    zoomLevel,
    fitScale,
    viewportSize,
    panOffset,
    routed,
  ]);
  const previousSize = useRef(canvasSize);
  useLayoutEffect(() => {
    if (viewport.current) {
      if (fitting.current) {
        viewport.current.scrollLeft = 0;
        viewport.current.scrollTop = 0;
      } else {
        viewport.current.scrollLeft +=
          (canvasSize.width - previousSize.current.width) / 2;
        viewport.current.scrollTop +=
          (canvasSize.height - previousSize.current.height) / 2;
      }
    }
    fitting.current = false;
    previousSize.current = canvasSize;
  }, [canvasSize, viewport]);
  useEffect(() => {
    resetZoom();
    setMoved(new Map());
    setFittedPositions(null);
  }, [graph, direction, resetZoom]);
  const option = useMemo(
    () =>
      topologyOption(
        graph,
        displayedPositions,
        fitScale,
        zoomRef.current,
        palette,
        routed,
      ),
    [graph, displayedPositions, fitScale, palette, zoomRef, routed],
  );

  // Fit the current (possibly dragged) arrangement without moving nodes.
  const fitToScreen = () => {
    fitting.current = true;
    resetZoom();
    setFittedPositions(new Map(displayedPositions));
    if (viewport.current) {
      viewport.current.scrollLeft = 0;
      viewport.current.scrollTop = 0;
    }
  };
  // Restore the calculated layout and default view.
  const resetView = () => {
    resetZoom();
    setMoved(new Map());
    setFittedPositions(null);
  };
  return (
    <Box
      sx={{ position: "relative", width: "100%", height: "100%", minHeight: 0 }}
    >
      <Box
        ref={viewport}
        role="img"
        aria-label={`Korrel8r graph with ${graph.nodes.length} nodes and ${graph.edges.length} edges`}
        sx={{ width: "100%", height: "100%", overflow: "auto" }}
      >
        <Box
          sx={{
            width: `max(100%, ${canvasSize.width}px)`,
            height: `max(100%, ${canvasSize.height}px)`,
          }}
        >
          <TopologyChart
            option={option}
            chart={chart}
            onRoam={(instance, event) => {
              const next = graphZoom(instance);
              if (next !== zoomRef.current) updateZoom(next, false, instance);
              if (event?.dx || event?.dy) addPan(event.dx, event.dy);
            }}
            onNodeMoved={(name, position) =>
              setMoved((previous) => new Map(previous).set(name, position))
            }
            onClick={(params) => {
              if (params.dataType === "edge") {
                const edge =
                  segments.get(params.name ?? "") ??
                  edges.get(params.name ?? "");
                if (edge) (onEdgeClick ?? actions.onEdgeClick)?.(edge);
                return;
              }
              if (params.dataType !== "node") return;
              const node = nodes.get(params.name ?? "");
              if (!node || node.unavailableReason) return;
              // Clicking the label opens query choices; clicking the icon
              // delegates node selection to the embedding application.
              if (
                node.queries.length > 1 &&
                params.event?.target?.type === "text" &&
                params.event.event
              ) {
                setMenu({
                  node,
                  x: params.event.event.clientX ?? 0,
                  y: params.event.event.clientY ?? 0,
                });
              } else {
                (onNodeClick ?? actions.onNodeClick)?.(node);
              }
            }}
            onContextMenu={(params) => {
              if (params.dataType !== "node") return;
              const node = nodes.get(params.name ?? "");
              const event = params.event?.event;
              if (node && event) {
                event.preventDefault();
                setMenu({ node, x: event.clientX ?? 0, y: event.clientY ?? 0 });
              }
            }}
          />
        </Box>
      </Box>
      <TopologyToolbar
        onToggleDirection={() => setDirection(direction === "LR" ? "TB" : "LR")}
        onZoomIn={() => zoom(1.25)}
        onZoomOut={() => zoom(0.8)}
        onFit={fitToScreen}
        onReset={resetView}
        onRefresh={onRefresh}
      />
      <QueryMenu
        menu={menu}
        onClose={() => setMenu(null)}
        onQuerySelect={(node, query) =>
          (onQuerySelect ?? actions.onQuerySelect)?.(node, query)
        }
      />
    </Box>
  );
}
