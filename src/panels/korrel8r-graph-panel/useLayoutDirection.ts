import { useState } from "react";
import type { LayoutDirection } from "./topologyLayout";

const KEY = "korrel8r.graph.direction";

function load(): LayoutDirection {
  try {
    return globalThis.localStorage?.getItem(KEY) === "LR" ? "LR" : "TB";
  } catch {
    return "TB"; // Storage can be blocked by the browser.
  }
}

/**
 * Graph layout direction, remembered in the browser so it survives refreshes,
 * reloads and other panels. Storage failures just lose the preference.
 */
export function useLayoutDirection(): [
  LayoutDirection,
  (direction: LayoutDirection) => void,
] {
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
