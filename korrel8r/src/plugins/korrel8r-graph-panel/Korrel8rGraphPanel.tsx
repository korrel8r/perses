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

import type { PanelPlugin } from '@perses-dev/plugin-system';

import { DEFAULT_NEIGHBOR_DEPTH } from './korrel8r-graph-panel-types';
import type { Korrel8rGraphPanelOptions, Korrel8rGraphPanelProps } from './korrel8r-graph-panel-types';
import { Korrel8rGraphPanelComponent } from './Korrel8rGraphPanelComponent';
import { Korrel8rGraphPanelQueryEditor } from './Korrel8rGraphPanelQueryEditor';
import { Korrel8rGraphPanelSettingsEditor } from './Korrel8rGraphPanelSettingsEditor';

export const Korrel8rGraphPanel: PanelPlugin<Korrel8rGraphPanelOptions, Korrel8rGraphPanelProps> = {
  PanelComponent: Korrel8rGraphPanelComponent,
  panelOptionsEditorComponents: [
    { label: 'Query', content: Korrel8rGraphPanelQueryEditor },
    { label: 'Settings', content: Korrel8rGraphPanelSettingsEditor },
  ],
  // This Query tab edits the panel spec, not Perses's built-in query model:
  // no built-in Perses query type returns Korrel8r graphs.
  hideQueryEditor: true,
  supportedQueryTypes: [],
  createInitialOptions: () => ({
    mode: 'neighbors',
    depth: DEFAULT_NEIGHBOR_DEPTH,
  }),
};
