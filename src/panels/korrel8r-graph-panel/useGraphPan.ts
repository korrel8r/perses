import { useCallback, useEffect, useRef, useState } from "react";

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
    const finishPan = () => {
      setPanOffset((current) =>
        current.x === pending.current.x && current.y === pending.current.y
          ? current
          : { ...pending.current },
      );
    };
    window.addEventListener("pointerup", finishPan, true);
    window.addEventListener("mouseup", finishPan, true);
    return () => {
      window.removeEventListener("pointerup", finishPan, true);
      window.removeEventListener("mouseup", finishPan, true);
    };
  }, []);
  // Stable identities: consumers keep them in effect dependency arrays.
  const addPan = useCallback((dx?: number, dy?: number) => {
    pending.current.x += dx ?? 0;
    pending.current.y += dy ?? 0;
  }, []);
  const resetPan = useCallback(() => {
    pending.current = { x: 0, y: 0 };
    setPanOffset((current) =>
      current.x === 0 && current.y === 0 ? current : { x: 0, y: 0 },
    );
  }, []);
  return {
    panOffset,
    addPan,
    resetPan,
  };
}
