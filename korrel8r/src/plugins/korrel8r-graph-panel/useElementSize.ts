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

import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

/**
 * Measure the CSS box of the element held by `element`, following resizes. Test environments and
 * older browsers without ResizeObserver fall back to window resize events.
 */
export function useElementSize<T extends HTMLElement>(element: RefObject<T | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const current = element.current;
    if (!current) return;
    const measure = (): void => {
      const { width, height } = current.getBoundingClientRect();
      if (width && height)
        setSize((previous) => (previous.width === width && previous.height === height ? previous : { width, height }));
    };
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    if (observer) {
      observer.observe(current);
      return (): void => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return (): void => window.removeEventListener('resize', measure);
  }, [element]);
  return size;
}
