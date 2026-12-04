import { Stack } from "@mui/material";
import { useDatasourceStore, useTimeRange } from "@perses-dev/plugin-system";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useMemo } from "react";
import type {
  Korrel8rDatasourceClient,
  Korrel8rGraph,
} from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import { ErrorNotice } from "./ErrorNotice";
import { EmptyGraph, LoadingGraph } from "./GraphPlaceholders";
import { GraphRefreshButton } from "./GraphRefreshButton";
import { graphFailure } from "./graphError";
import {
  DEFAULT_NEIGHBOR_DEPTH,
  type Korrel8rGraphPanelProps,
} from "./korrel8r-graph-panel-types";
import { Korrel8rTopology } from "./Korrel8rTopology";
import { parseGoals } from "./parseGoals";
import { toTopologyGraph } from "./toTopologyGraph";
import { validQuery } from "./validQuery";

/** What the user must fix in the Query tab before a graph can be requested. */
function configProblem(
  startQuery: string,
  mode: "neighbors" | "goals",
  goals: readonly string[],
): string | undefined {
  if (!startQuery) return "Set a Korrel8r query in Query.";
  if (!validQuery(startQuery))
    return "Enter a query as domain:class:selector in Query.";
  if (mode === "goals" && goals.length === 0)
    return "Set at least one goal class in Query.";
  return undefined;
}

export function Korrel8rGraphPanelComponent({
  spec,
  contentDimensions,
}: Korrel8rGraphPanelProps): ReactElement {
  const datasourceStore = useDatasourceStore();
  const { absoluteTimeRange } = useTimeRange();
  const startQuery = spec.startQuery?.trim() ?? "";
  const mode = spec.mode ?? "neighbors";
  // Goals are ignored in neighbors mode. Memoized on the spec string so the
  // topology below keeps a stable identity across unrelated renders.
  const goalSpec = mode === "goals" ? (spec.goals ?? "") : "";
  const goals = useMemo(() => parseGoals(goalSpec), [goalSpec]);
  const problem = configProblem(startQuery, mode, goals);
  // Memoized so the query key keeps a stable identity across unrelated
  // renders (fetch progress, size updates); react-query hashes it either way.
  const datasource = useMemo(
    () => ({
      kind: "Korrel8rDatasource",
      ...(spec.datasourceName ? { name: spec.datasourceName } : {}),
    }),
    [spec.datasourceName],
  );
  const graphStart = useMemo(
    () => ({
      queries: [startQuery],
      constraint: {
        start: absoluteTimeRange.start.toISOString(),
        end: absoluteTimeRange.end.toISOString(),
        ...(spec.limit === undefined ? {} : { limit: spec.limit }),
      },
    }),
    [startQuery, absoluteTimeRange, spec.limit],
  );
  // Include only the options used by this mode in both the request and its key.
  const graphRequest =
    mode === "goals"
      ? { mode, goals }
      : { mode, depth: spec.depth ?? DEFAULT_NEIGHBOR_DEPTH };
  const { data, error, isLoading, isFetching, refetch } = useQuery<
    Korrel8rGraph,
    Error
  >({
    queryKey: [
      "query",
      "Korrel8rGraphPanel",
      datasource,
      graphStart,
      graphRequest,
    ],
    enabled: !problem,
    queryFn: async ({ signal }) => {
      const client =
        await datasourceStore.getDatasourceClient<Korrel8rDatasourceClient>(
          datasource,
        );
      return graphRequest.mode === "goals"
        ? client.graphGoals(graphStart, graphRequest.goals, signal)
        : client.graphNeighbors(graphStart, graphRequest.depth, signal);
    },
  });
  // A stable graph identity preserves the user's drag, fit and zoom state on
  // unrelated panel renders (including fetch-progress and size updates).
  const topology = useMemo(
    () =>
      data && Array.isArray(data.nodes)
        ? toTopologyGraph(data, {
            startQueries: [startQuery],
            goalClasses: goals,
          })
        : undefined,
    [data, startQuery, goals],
  );

  if (problem) return <div role="status">{problem}</div>;

  const refetchGraph = () => void refetch();
  const loading = isLoading || isFetching;
  const failure = loading ? undefined : graphFailure(error, data);
  if (!loading && !failure && topology?.nodes.length)
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "relative",
          width: "100%",
          height: contentDimensions?.height || 340,
          minHeight: 0,
        }}
      >
        <div style={{ flex: "1 1 0", minHeight: 0 }}>
          <Korrel8rTopology graph={topology} onRefresh={refetchGraph} />
        </div>
      </div>
    );

  // Every non-graph state keeps a refresh button above its placeholder.
  return (
    <>
      <Stack
        direction="row"
        justifyContent="flex-end"
        sx={{ bgcolor: "background.paper" }}
      >
        <GraphRefreshButton onRefresh={refetchGraph} loading={loading} />
      </Stack>
      {loading ? (
        <LoadingGraph />
      ) : failure ? (
        <ErrorNotice {...failure} />
      ) : !data ? (
        <div role="status">No Korrel8r graph response.</div>
      ) : (
        <EmptyGraph />
      )}
    </>
  );
}
