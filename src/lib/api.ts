"use client";

import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

export async function send<T>(path: string, method = "GET", body?: unknown, key?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(key ? { "Idempotency-Key": key } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach Penny Wallet. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403 && data.error === "Not authorized") window.location.assign("/login");
    throw new ApiError(data.error ?? "Something went wrong. Please try again.", res.status);
  }
  return data as T;
}

/** Loads something, and offers a way to load it again. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>({ path });
  const reload = useCallback(
    () =>
      send<T>(path)
        .then((data) => setState({ path, data }))
        .catch((err: Error) => setState((old) => ({ path, data: old.path === path ? old.data : undefined, error: err.message }))),
    [path]
  );
  useEffect(() => {
    reload();
  }, [reload]);
  // While a new address loads, the old answer must not show under the new filter.
  const current = state.path === path ? state : { path };
  return { data: current.data as T | undefined, error: current.error as string | undefined, reload };
}

export const pw = (n: number) => `${n.toLocaleString("en-US")} PW`;
export const when = (iso: string) => new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
/** Payout amounts in dollars, worked out from whole coins. */
export const usd = (coins: number) => `$${Math.floor(coins / 100).toLocaleString("en-US")}.${String(coins % 100).padStart(2, "0")}`;
