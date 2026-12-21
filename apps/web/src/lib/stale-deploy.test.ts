import { describe, expect, it } from "bun:test";
import {
  isStaleDeployError,
  RELOAD_GUARD_MS,
  shouldReload,
} from "./stale-deploy";

function store(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("isStaleDeployError", () => {
  it("spots a missing chunk by name", () => {
    const error = new Error("whatever");
    error.name = "ChunkLoadError";
    expect(isStaleDeployError(error)).toBe(true);
  });

  it("spots the messages browsers give for a missing script", () => {
    for (const message of [
      "Loading chunk 4821 failed.",
      "Loading CSS chunk app-layout failed",
      "Failed to fetch dynamically imported module: https://x/_next/a.js",
      "error loading dynamically imported module",
      "Importing a module script failed.",
      'Failed to find Server Action "abc". This request might be from an older or newer deployment.',
    ]) {
      expect(isStaleDeployError(new Error(message))).toBe(true);
    }
  });

  it("leaves other errors to the error page", () => {
    expect(isStaleDeployError(new Error("Cannot read properties"))).toBe(false);
    expect(isStaleDeployError("Loading chunk 1 failed")).toBe(false);
    expect(isStaleDeployError(null)).toBe(false);
  });
});

describe("shouldReload", () => {
  it("reloads when nothing reloaded before", () => {
    expect(shouldReload(store(), 1000)).toBe(true);
  });

  it("holds off within a minute of the last reload", () => {
    const now = 10_000_000;
    const recent = store({ "flik:stale-deploy-reload": String(now - 5000) });
    expect(shouldReload(recent, now)).toBe(false);
  });

  it("reloads again once the minute has passed", () => {
    const now = 10_000_000;
    const old = store({
      "flik:stale-deploy-reload": String(now - RELOAD_GUARD_MS - 1),
    });
    expect(shouldReload(old, now)).toBe(true);
  });
});
