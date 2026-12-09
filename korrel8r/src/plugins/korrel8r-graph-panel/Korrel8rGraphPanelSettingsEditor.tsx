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

import { TextField } from '@mui/material';
import { OptionsEditorGroup } from '@perses-dev/components';
import type { OptionsEditorProps } from '@perses-dev/plugin-system';
import type { ReactElement } from 'react';

import type { Korrel8rGraphPanelOptions } from './korrel8r-graph-panel-types';

export function Korrel8rGraphPanelSettingsEditor({
  value,
  onChange,
}: OptionsEditorProps<Korrel8rGraphPanelOptions>): ReactElement {
  return (
    <OptionsEditorGroup title="Korrel8r datasource">
      <TextField
        label="Korrel8r datasource name"
        value={value.datasourceName ?? ''}
        helperText="Leave blank to use the default Korrel8r datasource"
        onChange={(e) => onChange({ ...value, datasourceName: e.target.value || undefined })}
        fullWidth
      />
    </OptionsEditorGroup>
  );
}
