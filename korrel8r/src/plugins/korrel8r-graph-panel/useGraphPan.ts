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

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Track ECharts' internal pans for the outer scroll surface. ECharts pans
 * inside its own canvas at a fixed size; the scroll surface only grows once
 * the gesture ends, including when the pointer is released outside it.
 * (Resizing the canvas on every pan step moves its center beneath the
 * pointer.)
 */
export function useGraphPan(): {
  panOffset: { x: number; y: number };
  addPan: (dx?: number, dy?: number) => void;
  resetPan: () => void;
} {
  const pending = useRef({ x: 0, y: 0 });
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const finishPan = (): void => {
      setPanOffset((current) =>
        current.x === pending.current.x && current.y === pending.current.y ? current : { ...pending.current },
      );
    };
    window.addEventListener('pointerup', finishPan, true);
    window.addEventListener('mouseup', finishPan, true);
    return (): void => {
      window.removeEventListener('pointerup', finishPan, true);
      window.removeEventListener('mouseup', finishPan, true);
    };
  }, []);
  // Stable identities: consumers keep them in effect dependency arrays.
  const addPan = useCallback((dx?: number, dy?: number) => {
    pending.current.x += dx ?? 0;
    pending.current.y += dy ?? 0;
  }, []);
  const resetPan = useCallback(() => {
    pending.current = { x: 0, y: 0 };
    setPanOffset((current) => (current.x === 0 && current.y === 0 ? current : { x: 0, y: 0 }));
  }, []);
  return {
    panOffset,
    addPan,
    resetPan,
  };
}
