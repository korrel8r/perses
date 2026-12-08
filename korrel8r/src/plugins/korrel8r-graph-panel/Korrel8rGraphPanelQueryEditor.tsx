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

import { Stack, TextField, Typography } from '@mui/material';
import { OptionsEditorGroup } from '@perses-dev/components';
import { useDatasourceStore } from '@perses-dev/plugin-system';
import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import { useQueries, useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { WholeNumberField } from '../../components/WholeNumberField';
import type { Korrel8rDatasourceClient } from '../korrel8r-datasource/korrel8r-datasource-types';
import { DEFAULT_NEIGHBOR_DEPTH } from './korrel8r-graph-panel-types';
import type { Korrel8rGraphPanelOptions } from './korrel8r-graph-panel-types';
import { Korrel8rGoalsInput } from './Korrel8rGoalsInput';
import { Korrel8rQueryInput } from './Korrel8rQueryInput';
import { parseGoals } from './parseGoals';
import { queryProblem } from './queryCompletion';
import { validQuery } from './validQuery';

const STALE_MS = 5 * 60 * 1000;

/** Load domain and class metadata through the same datasource as the graph. */
function useKorrel8rMetadata(datasourceName?: string): {
  domains: UseQueryResult<Array<{ name: string; description?: string }>>;
  classesByDomain: Map<string, string[] | undefined>;
} {
  const store = useDatasourceStore();
  const datasource = {
    kind: 'Korrel8rDatasource',
    ...(datasourceName ? { name: datasourceName } : {}),
  };
  const client = (): Promise<Korrel8rDatasourceClient> =>
    store.getDatasourceClient<Korrel8rDatasourceClient>(datasource);
  const domains = useQuery({
    queryKey: ['korrel8r', 'domains', datasource],
    queryFn: async ({ signal }) => (await client()).listDomains(signal),
    staleTime: STALE_MS,
    retry: false,
  });
  const names = (domains.data ?? []).map((d) => d.name);
  const classes = useQueries({
    queries: names.map((domain) => ({
      queryKey: ['korrel8r', 'classes', datasource, domain],
      queryFn: async ({ signal }: { signal?: AbortSignal }): Promise<string[]> =>
        (await client()).listClasses(domain, signal),
      staleTime: STALE_MS,
      retry: false,
    })),
  });
  const classesByDomain = new Map(names.map((domain, i) => [domain, classes[i]?.data]));
  return { domains, classesByDomain };
}

/** Panel-managed graph requests need a custom tab until Perses has a graph query type. */
export function Korrel8rGraphPanelQueryEditor({
  value,
  onChange,
}: OptionsEditorProps<Korrel8rGraphPanelOptions>): ReactElement {
  const mode = value.mode ?? 'neighbors';
  const goals = parseGoals(value.goals ?? '');
  const startQuery = value.startQuery ?? '';
  const { domains, classesByDomain } = useKorrel8rMetadata(value.datasourceName);
  const metadata = { domains: domains.data, classesByDomain };
  const problem = queryProblem(startQuery, metadata);

  let metadataNote: string | undefined;
  if (domains.error)
    metadataNote = `Could not load domains and classes (${String(domains.error)}); type values instead.`;
  else if (domains.isLoading) metadataNote = 'Loading domains and classes…';

  return (
    <Stack spacing={2}>
      <OptionsEditorGroup title="Start">
        <Stack spacing={1}>
          <Korrel8rQueryInput
            label="Korrel8r query"
            value={startQuery}
            onChange={(query) => onChange({ ...value, startQuery: query })}
            metadata={metadata}
            error={!validQuery(startQuery) || !!problem}
            helperText={problem ?? 'Type to complete domain and class, then enter a selector.'}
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
                mode: e.target.value as 'neighbors' | 'goals',
              })
            }
            fullWidth
          >
            <option value="neighbors">Neighbors</option>
            <option value="goals">Goals</option>
          </TextField>
          {mode === 'goals' ? (
            <Korrel8rGoalsInput
              label="Goal classes"
              value={goals}
              onChange={(next) => onChange({ ...value, goals: next.join(', ') })}
              metadata={metadata}
            />
          ) : (
            <WholeNumberField
              label="Neighbor depth"
              value={value.depth ?? DEFAULT_NEIGHBOR_DEPTH}
              emptyValue={DEFAULT_NEIGHBOR_DEPTH}
              min={0}
              required
              helperText="Correlation steps from the start, 0 returns only the start results"
              onChange={(depth) => onChange({ ...value, depth })}
            />
          )}
          <WholeNumberField
            label="Result limit"
            value={value.limit}
            min={1}
            helperText="Maximum results per query; blank is unlimited"
            onChange={(limit) => onChange({ ...value, limit })}
          />
        </Stack>
      </OptionsEditorGroup>
    </Stack>
  );
}
