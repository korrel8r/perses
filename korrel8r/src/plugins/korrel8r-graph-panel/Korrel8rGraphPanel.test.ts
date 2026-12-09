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

import { Korrel8rGraphPanel } from './Korrel8rGraphPanel';
import { Korrel8rGraphPanelQueryEditor } from './Korrel8rGraphPanelQueryEditor';
import { Korrel8rGraphPanelSettingsEditor } from './Korrel8rGraphPanelSettingsEditor';

vi.mock('./Korrel8rGraphPanelComponent', () => ({
  Korrel8rGraphPanelComponent: (): null => null,
}));
vi.mock('./Korrel8rGraphPanelQueryEditor', () => ({
  Korrel8rGraphPanelQueryEditor: (): null => null,
}));
vi.mock('./Korrel8rGraphPanelSettingsEditor', () => ({
  Korrel8rGraphPanelSettingsEditor: (): null => null,
}));

test('can be added without a Perses query type', () => {
  expect(Korrel8rGraphPanel.hideQueryEditor).toBe(true);
  expect(Korrel8rGraphPanel.supportedQueryTypes).toEqual([]);
  expect(Korrel8rGraphPanel.panelOptionsEditorComponents).toEqual([
    { label: 'Query', content: Korrel8rGraphPanelQueryEditor },
    { label: 'Settings', content: Korrel8rGraphPanelSettingsEditor },
  ]);
  expect(Korrel8rGraphPanel.createInitialOptions()).toEqual({
    mode: 'neighbors',
    depth: 2,
  });
});
