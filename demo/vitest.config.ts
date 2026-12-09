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

import { defineConfig, mergeConfig } from 'vitest/config';

import pluginConfig from '../korrel8r/vitest.config.ts';

// The demo is not part of the plugin workspace (nor of the upstream pull request), so it has its own test run
// that reuses the plugin's test configuration.
export default mergeConfig(
  pluginConfig,
  defineConfig({
    test: {
      root: import.meta.dirname,
      include: ['*.test.{ts,tsx}'],
    },
  }),
);
