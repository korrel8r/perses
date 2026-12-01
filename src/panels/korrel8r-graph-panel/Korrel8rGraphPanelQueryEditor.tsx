import { Stack, TextField, Typography } from "@mui/material";
import { OptionsEditorGroup } from "@perses-dev/components";
import { useDatasourceStore } from "@perses-dev/plugin-system";
import type { OptionsEditorProps } from "@perses-dev/plugin-system";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import type { Korrel8rDatasourceClient } from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import {
  DEFAULT_NEIGHBOR_DEPTH,
  type Korrel8rGraphPanelOptions,
} from "./korrel8r-graph-panel-types";
import { queryProblem } from "./queryCompletion";
import { Korrel8rGoalsInput } from "./Korrel8rGoalsInput";
import { Korrel8rQueryInput } from "./Korrel8rQueryInput";
import { parseGoals } from "./parseGoals";
import { validQuery } from "./validQuery";

const STALE_MS = 5 * 60 * 1000;

/** Parse an optional whole number >= min; empty or invalid input clears it. */
function wholeNumber(text: string, min: number): number | undefined {
  if (text.trim() === "") return undefined;
  const value = Number(text);
  return Number.isSafeInteger(value) ? Math.max(min, value) : undefined;
}

/** Load domain and class metadata through the same datasource as the graph. */
function useKorrel8rMetadata(datasourceName?: string) {
  const store = useDatasourceStore();
  const datasource = {
    kind: "Korrel8rDatasource",
    ...(datasourceName ? { name: datasourceName } : {}),
  };
  const client = () =>
    store.getDatasourceClient<Korrel8rDatasourceClient>(datasource);
  const domains = useQuery({
    queryKey: ["korrel8r", "domains", datasource],
    queryFn: async ({ signal }) => (await client()).listDomains(signal),
    staleTime: STALE_MS,
    retry: false,
  });
  const names = (domains.data ?? []).map((d) => d.name);
  const classes = useQueries({
    queries: names.map((domain) => ({
      queryKey: ["korrel8r", "classes", datasource, domain],
      queryFn: async ({ signal }: { signal?: AbortSignal }) =>
        (await client()).listClasses(domain, signal),
      staleTime: STALE_MS,
      retry: false,
    })),
  });
  const classesByDomain = new Map(
    names.map((domain, i) => [domain, classes[i]?.data]),
  );
  return { domains, classesByDomain };
}

/** Panel-managed graph requests need a custom tab until Perses has a graph query type. */
export function Korrel8rGraphPanelQueryEditor({
  value,
  onChange,
}: OptionsEditorProps<Korrel8rGraphPanelOptions>): ReactElement {
  const mode = value.mode ?? "neighbors";
  const goals = parseGoals(value.goals ?? "");
  const startQuery = value.startQuery ?? "";
  const { domains, classesByDomain } = useKorrel8rMetadata(
    value.datasourceName,
  );
  const metadata = { domains: domains.data, classesByDomain };
  const problem = queryProblem(startQuery, metadata);

  const metadataNote = domains.error
    ? `Could not load domains and classes (${String(domains.error)}); type values instead.`
    : domains.isLoading
      ? "Loading domains and classes…"
      : undefined;

  return (
    <Stack spacing={2}>
      <OptionsEditorGroup title="Start">
        <Stack spacing={1}>
          <Korrel8rQueryInput
            label="Korrel8r query"
            value={startQuery}
            onChange={(startQuery) => onChange({ ...value, startQuery })}
            metadata={metadata}
            error={!validQuery(startQuery) || !!problem}
            helperText={
              problem ??
              "Type to complete domain and class, then enter a selector."
            }
          />
          {metadataNote && (
            <Typography variant="caption" color="text.secondary">
              {metadataNote}
            </Typography>
          )}
        </Stack>
      </OptionsEditorGroup>

      <OptionsEditorGroup title="Search">
        <Stack spacing={2}>
          <TextField
            select
            label="Graph mode"
            value={mode}
            // A native select keeps the control simple and keyboard-friendly.
            SelectProps={{ native: true }}
            onChange={(e) =>
              onChange({
                ...value,
                mode: e.target.value as "neighbors" | "goals",
              })
            }
            fullWidth
          >
            <option value="neighbors">Neighbors</option>
            <option value="goals">Goals</option>
          </TextField>
          {mode === "goals" ? (
            <Korrel8rGoalsInput
              label="Goal classes"
              value={goals}
              onChange={(next) =>
                onChange({ ...value, goals: next.join(", ") })
              }
              metadata={metadata}
            />
          ) : (
            <TextField
              label="Neighbor depth"
              type="number"
              inputProps={{ min: 0, required: true }}
              value={value.depth ?? DEFAULT_NEIGHBOR_DEPTH}
              helperText="Correlation steps from the start, 0 returns only the start results"
              onChange={(e) =>
                onChange({
                  ...value,
                  depth:
                    wholeNumber(e.target.value, 0) ?? DEFAULT_NEIGHBOR_DEPTH,
                })
              }
              fullWidth
            />
          )}
          <TextField
            label="Result limit"
            type="number"
            inputProps={{ min: 1 }}
            value={value.limit ?? ""}
            helperText="Maximum results per query; blank is unlimited"
            onChange={(e) =>
              onChange({ ...value, limit: wholeNumber(e.target.value, 1) })
            }
            fullWidth
          />
        </Stack>
      </OptionsEditorGroup>
    </Stack>
  );
}
