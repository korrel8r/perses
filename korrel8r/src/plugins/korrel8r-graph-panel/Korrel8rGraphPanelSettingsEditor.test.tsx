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

import { fireEvent, render, screen } from '@testing-library/react';

import { Korrel8rGraphPanelSettingsEditor } from './Korrel8rGraphPanelSettingsEditor';

test('selects a named datasource without replacing query options', () => {
  const onChange = vi.fn();
  render(
    <Korrel8rGraphPanelSettingsEditor
      value={{ startQuery: 'mock:foo:x', mode: 'neighbors', depth: 2 }}
      onChange={onChange}
    />,
  );
  expect(screen.queryByLabelText('Graph mode')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/Korrel8r datasource name/), {
    target: { value: 'local' },
  });
  expect(onChange).toHaveBeenCalledWith({
    startQuery: 'mock:foo:x',
    mode: 'neighbors',
    depth: 2,
    datasourceName: 'local',
  });
});
