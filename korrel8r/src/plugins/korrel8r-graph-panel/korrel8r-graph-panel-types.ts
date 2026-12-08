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

import type { PanelProps } from '@perses-dev/plugin-system';

export const DEFAULT_NEIGHBOR_DEPTH = 2;

// Graph data is not a Perses TimeSeriesData result. The panel manages its
// datasource request directly until a graph-specific query plugin exists.
export interface Korrel8rGraphPanelOptions {
  startQuery?: string;
  mode?: 'neighbors' | 'goals'; // Defaults to neighbors for existing dashboards.
  goals?: string; // Goal classes separated by commas or newlines.
  depth?: number; // Required for neighbors; optional here for existing saved panels. 0 returns only the start.
  limit?: number; // Maximum results per query; omit for the server default.
  datasourceName?: string; // Omit to select the default Korrel8r datasource.
}

export type Korrel8rGraphPanelProps = PanelProps<Korrel8rGraphPanelOptions>;
