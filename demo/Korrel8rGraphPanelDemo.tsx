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

// Only the demo federation entry imports this file. Never persist callbacks in the panel spec.
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useState } from 'react';
import type { ReactElement } from 'react';

import type { Korrel8rGraphPanelProps } from '../korrel8r/src/plugins/korrel8r-graph-panel/korrel8r-graph-panel-types';
import { Korrel8rGraphPanel as productionPanel } from '../korrel8r/src/plugins/korrel8r-graph-panel/Korrel8rGraphPanel';
import { Korrel8rGraphPanelComponent } from '../korrel8r/src/plugins/korrel8r-graph-panel/Korrel8rGraphPanelComponent';
import { TopologyActionsContext } from '../korrel8r/src/plugins/korrel8r-graph-panel/TopologyActionsContext';

export * from '../korrel8r/src/plugins/korrel8r-graph-panel';

export function DemoPanelComponent(props: Korrel8rGraphPanelProps): ReactElement {
  const [popup, setPopup] = useState<{ title: string; value: unknown } | null>(null);
  const close = () => setPopup(null);
  return (
    <TopologyActionsContext.Provider
      value={{
        onNodeClick: (node) => setPopup({ title: 'Node click', value: node }),
        onEdgeClick: (edge) => setPopup({ title: 'Edge click', value: edge }),
        onQuerySelect: (node, query) => setPopup({ title: 'Query selected', value: { node, query } }),
      }}
    >
      <Korrel8rGraphPanelComponent {...props} />
      <Dialog open={popup !== null} onClose={close} maxWidth="md" fullWidth aria-labelledby="demo-click-title">
        <DialogTitle id="demo-click-title">{popup?.title}</DialogTitle>
        <DialogContent dividers>
          <Box
            component="pre"
            sx={{
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
          >
            {popup ? JSON.stringify(popup.value, null, 2) : ''}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Close</Button>
        </DialogActions>
      </Dialog>
    </TopologyActionsContext.Provider>
  );
}

// Keep the production plugin metadata and editors; replace only its component.
export const Korrel8rGraphPanel: typeof productionPanel = {
  ...productionPanel,
  PanelComponent: DemoPanelComponent,
};
