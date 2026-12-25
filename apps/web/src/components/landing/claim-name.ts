"use client";

import { useSyncExternalStore } from "react";

/** The name typed in either claim form, so the last shelf can print it. */
let current = "";
const listeners = new Set<() => void>();

export function setClaimName(name: string) {
  current = name;
  for (const listener of listeners) {
    listener();
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useClaimName = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => ""
  );
