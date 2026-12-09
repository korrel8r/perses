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

import { useState } from 'react';

import type { LayoutDirection } from './topologyLayout';

const KEY = 'korrel8r.graph.direction';

function load(): LayoutDirection {
  try {
    return globalThis.localStorage?.getItem(KEY) === 'LR' ? 'LR' : 'TB';
  } catch {
    return 'TB'; // Storage can be blocked by the browser.
  }
}

/**
 * Graph layout direction, remembered in the browser so it survives refreshes,
 * reloads and other panels. Storage failures just lose the preference.
 */
export function useLayoutDirection(): [LayoutDirection, (direction: LayoutDirection) => void] {
  const [direction, set] = useState<LayoutDirection>(load);
  return [
    direction,
    (next) => {
      set(next);
      try {
        globalThis.localStorage?.setItem(KEY, next);
      } catch {
        // Ignore: the preference is not remembered.
      }
    },
  ];
}
