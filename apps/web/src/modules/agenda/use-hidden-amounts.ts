"use client";

import { useSyncExternalStore } from "react";

const KEY = "plms-hide-amounts";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changes it too.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Kept only in this browser. Null until the browser has been asked. */
export const useHiddenAmounts = () =>
  useSyncExternalStore<boolean | null>(
    subscribe,
    () => localStorage.getItem(KEY) !== null,
    () => null,
  );

export function setHiddenAmounts(hidden: boolean) {
  if (hidden) localStorage.setItem(KEY, "1");
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}
