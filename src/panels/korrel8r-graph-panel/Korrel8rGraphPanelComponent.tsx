import {
  Alert,
  Box,
  CircularProgress,
  Stack,
  SvgIcon,
  Typography,
} from "@mui/material";
import { useDatasourceStore, useTimeRange } from "@perses-dev/plugin-system";
import { useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { useMemo } from "react";
import type {
  Korrel8rDatasourceClient,
  Korrel8rGraph,
} from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import {
  Korrel8rHTTPError,
  Korrel8rResponseError,
} from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import { GraphRefreshButton } from "./GraphRefreshButton";
import { JsonResponse, JsonText } from "./JsonResponse";
import {
  DEFAULT_NEIGHBOR_DEPTH,
  type Korrel8rGraphPanelProps,
} from "./korrel8r-graph-panel-types";
import { Korrel8rTopology } from "./Korrel8rTopology";
import { parseGoals } from "./parseGoals";
import { toTopologyGraph } from "./toTopologyGraph";
import { validQuery } from "./validQuery";

function errorAdvice(error: Error): string {
  if (error instanceof Korrel8rResponseError)
    return "The response is not a valid graph. Check the Korrel8r API version.";
  if (error instanceof Korrel8rHTTPError) {
    if (error.status === 401 || error.status === 403)
      return error.source === "proxy"
        ? "Check the Perses proxy Secret, token permissions, and token expiry. The rejection may come from the proxy or Korrel8r."
        : "Check Korrel8r credentials and token permissions.";
    if (error.status === 404)
      return "Check the datasource API URL and proxy endpoint allowlist.";
    if (error.status === 502 || error.status === 503 || error.status === 504)
      return "Check the Korrel8r route, service endpoints, pods, and proxy configuration.";
    if (error.status >= 400 && error.status < 500)
      return "Check the graph query and datasource configuration.";
    return "Check the Korrel8r server and Perses proxy logs.";
  }
  if (/timed out/i.test(error.message))
    return "The request timed out. Check Korrel8r and the network, then refresh.";
  return "Check the datasource URL, network connection, browser CORS, and Perses proxy.";
}

function LoadingIndicator(): ReactElement {
  return (
    <div
      role="status"
      style={{ display: "flex", alignItems: "center", gap: 8 }}
    >
      <CircularProgress size={18} aria-label="Loading Korrel8r graph" />
      <span>Loading Korrel8r graph…</span>
    </div>
  );
}

/** Centered placeholder for a valid response with no nodes. */
function EmptyGraph(): ReactElement {
  return (
    <Box
      sx={{
        flex: "1 1 0",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.5,
        m: 1,
        border: 2,
        borderStyle: "dashed",
        borderColor: "divider",
        borderRadius: 1,
        color: "text.secondary",
        textAlign: "center",
      }}
    >
      <SvgIcon sx={{ fontSize: 48, opacity: 0.6 }} aria-hidden>
        {/* Dashed nodes: a graph with nothing in it. */}
        <circle
          cx="12"
          cy="12"
          r="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <circle
          cx="5"
          cy="6"
          r="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <circle
          cx="19"
          cy="6"
          r="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
        <circle
          cx="12"
          cy="20"
          r="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2 2"
        />
      </SvgIcon>
      <Typography variant="subtitle1" role="status">
        Graph is empty.
      </Typography>
      <Typography variant="caption">
        No results matched the start query. Try a different query or time range.
      </Typography>
    </Box>
  );
}

export function Korrel8rGraphPanelComponent({
  spec,
  contentDimensions,
}: Korrel8rGraphPanelProps): ReactElement {
  const datasourceStore = useDatasourceStore();
  const { absoluteTimeRange } = useTimeRange();
  const startQuery = spec.startQuery?.trim() ?? "";
  const mode = spec.mode ?? "neighbors";
  const goals = parseGoals(spec.goals ?? "");
  const datasource = {
    kind: "Korrel8rDatasource",
    ...(spec.datasourceName ? { name: spec.datasourceName } : {}),
  };
  const graphStart = {
    queries: [startQuery],
    constraint: {
      start: absoluteTimeRange.start.toISOString(),
      end: absoluteTimeRange.end.toISOString(),
      ...(spec.limit === undefined ? {} : { limit: spec.limit }),
    },
  };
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
    enabled:
      validQuery(spec.startQuery ?? "") &&
      (mode !== "goals" || goals.length > 0),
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
  const goalClasses = mode === "goals" ? (spec.goals ?? "") : "";
  const topology = useMemo(
    () =>
      data && Array.isArray(data.nodes)
        ? toTopologyGraph(data, {
            startQueries: [startQuery],
            goalClasses: parseGoals(goalClasses),
          })
        : undefined,
    [data, startQuery, goalClasses],
  );

  if (!startQuery)
    return <div role="status">Set a Korrel8r query in Query.</div>;
  if (!validQuery(spec.startQuery ?? ""))
    return (
      <div role="status">Enter a query as domain:class:selector in Query.</div>
    );
  if (mode === "goals" && goals.length === 0)
    return <div role="status">Set at least one goal class in Query.</div>;
  const refresh = (
    <Stack
      direction="row"
      justifyContent="flex-end"
      sx={{ bgcolor: "background.paper" }}
    >
      <GraphRefreshButton onRefresh={() => void refetch()} />
    </Stack>
  );
  if (isLoading)
    return (
      <>
        {refresh}
        <LoadingIndicator />
      </>
    );
  // Never present an error-bearing response as an empty graph, even if a
  // datasource client bypasses response validation.
  const dataError =
    data && "error" in data && typeof data.error === "string"
      ? new Korrel8rResponseError(data)
      : undefined;
  const reportedError = error ?? dataError;
  let errorNotice: ReactElement | undefined;
  if (reportedError) {
    const error = reportedError;
    const isHttpError = error instanceof Korrel8rHTTPError;
    const body =
      (isHttpError || error instanceof Korrel8rResponseError) &&
      error.body !== "" &&
      error.body != null
        ? error.body
        : { error: error.message };
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string" &&
      body.error.trim()
        ? body.error
        : error.message;
    // OpenShift's router returns an HTML 503 page when a route has no working
    // backend. Avoid dumping that entire page as the primary error message.
    if (
      isHttpError &&
      error.status === 503 &&
      typeof body === "string" &&
      body.includes("Application is not available")
    ) {
      errorNotice = (
        <div role="alert">
          <strong>Korrel8r is unavailable (HTTP 503)</strong>
          <p>
            The configured Korrel8r route has no available backend. Check the
            datasource URL and the OpenShift route, service endpoints and pods.
          </p>
          <details>
            <summary>Full server response</summary>
            <JsonText value={body} />
          </details>
        </div>
      );
    } else {
      errorNotice = (
        <div role="alert">
          <strong>
            {isHttpError
              ? `Graph request failed (HTTP ${error.status} ${error.statusText})`
              : "Korrel8r graph request failed"}
          </strong>
          <p>{message}</p>
          <p>
            {dataError
              ? "Check the graph query and datasource configuration."
              : errorAdvice(error)}
          </p>
          <details>
            <summary>Full error response</summary>
            <JsonText value={body} />
          </details>
        </div>
      );
    }
  }
  if (errorNotice && (!data || dataError))
    return (
      <>
        {refresh}
        {errorNotice}
      </>
    );
  if (!data)
    return (
      <>
        {refresh}
        <div role="status">No Korrel8r graph response.</div>
      </>
    );
  if (!topology)
    return (
      <>
        {refresh}
        <Alert severity="info" role="status">
          Empty graph
        </Alert>
      </>
    );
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
      {errorNotice && <div style={{ flex: "0 0 auto" }}>{errorNotice}</div>}
      {isFetching && (
        <div
          style={{
            position: "absolute",
            zIndex: 1,
            right: 8,
            bottom: 8,
            background: "inherit",
          }}
        >
          <LoadingIndicator />
        </div>
      )}
      {topology.nodes.length > 0 ? (
        <div style={{ flex: "1 1 0", minHeight: 0 }}>
          <Korrel8rTopology graph={topology} onRefresh={() => void refetch()} />
        </div>
      ) : (
        <>
          {refresh}
          <EmptyGraph />
        </>
      )}
      <JsonResponse value={data} />
    </div>
  );
}
