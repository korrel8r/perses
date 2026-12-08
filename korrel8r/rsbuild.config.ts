// Copyright The Perses Authors
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import { createConfigForPlugin } from '../rsbuild.shared';

/**
 * Creates the rsbuild config, exposing the datasource and the graph panel entry point.
 */
export function createConfig(graphPanelEntry: string) {
  return createConfigForPlugin({
    name: 'Korrel8r',
    rsbuildConfig: {
      server: { port: 3030 },
    },
    moduleFederation: {
      exposes: {
        './Korrel8rDatasource': './src/plugins/korrel8r-datasource/index.ts',
        './Korrel8rGraphPanel': graphPanelEntry,
      },
      shared: {
        react: { requiredVersion: '^18.3.0 || ^19.0.0', singleton: true },
        'react/jsx-runtime': { requiredVersion: '^18.3.0 || ^19.0.0', singleton: true },
        'react-dom': { requiredVersion: '^18.3.0 || ^19.0.0', singleton: true },
        echarts: { singleton: true },
        'date-fns': { singleton: true },
        'date-fns-tz': { singleton: true },
        lodash: { singleton: true },
        '@perses-dev/components': { singleton: true },
        '@perses-dev/plugin-system': { singleton: true },
        '@perses-dev/explore': { singleton: true },
        '@perses-dev/dashboards': { singleton: true },
        '@emotion/react': { requiredVersion: '^11.11.3', singleton: true },
        '@emotion/styled': { singleton: true },
        '@hookform/resolvers': { singleton: true },
        '@tanstack/react-query': { singleton: true },
        'react-hook-form': { singleton: true },
      },
    },
  });
}

// KORREL8R_PANEL_ENTRY lets the demo (scripts/run-demo.sh) swap in its own panel entry.
export default createConfig(process.env.KORREL8R_PANEL_ENTRY ?? './src/plugins/korrel8r-graph-panel/index.ts');
