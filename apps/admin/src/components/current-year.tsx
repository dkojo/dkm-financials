"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * The current year, read in the browser, so 1 January rolls over with no
 * redeploy. Prerendering cannot read the clock, so the HTML leaves it blank.
 */
export function CurrentYear() {
  return useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => null,
  );
}
