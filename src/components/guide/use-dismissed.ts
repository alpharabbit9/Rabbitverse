"use client";

import { useCallback, useSyncExternalStore } from "react";

/*
  "I've read this" flags, per browser. localStorage because a dismissed hint is a
  preference of this screen, not a fact about the user worth a database column.
*/

const EVENT = "rv:dismissed";
/** Backs the flags when storage is blocked, so a dismiss still works this visit. */
const memory = new Map<string, boolean>();

function read(key: string): boolean {
  const cached = memory.get(key);
  if (cached !== undefined) return cached;
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** `null` until the browser has answered, so the server never guesses wrong. */
export function useDismissed(name: string): [boolean | null, (value: boolean) => void] {
  const key = `rv:dismissed:${name}`;
  const value = useSyncExternalStore<boolean | null>(subscribe, () => read(key), () => null);
  const set = useCallback(
    (next: boolean) => {
      memory.set(key, next);
      try {
        if (next) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {
        // Kept in `memory` for this visit.
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}
