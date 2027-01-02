import { z } from "zod";
export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
    public fields: Record<string, string> = {},
    public seconds = 0,
  ) {
    super(code);
  }
}
// A late 401 from a background refresh must not override explicit logout.
let signingOut = false;
export async function signOut() {
  if (signingOut) return;
  signingOut = true;
  try {
    await api("/auth/logout", z.undefined(), "POST");
    leave();
  } catch (error) {
    signingOut = false;
    if (error instanceof ApiError && error.status === 401) {
      leave();
      return;
    }
    throw error;
  }
}
export function leave(expired = false) {
  if (expired && signingOut) return;
  const l = document.documentElement.lang;
  const path = location.pathname.slice(3);
  document.body.style.visibility = "hidden";
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel("garden-session");
    channel.postMessage("end");
    channel.close();
  }
  location.replace(
    "/" + l + (expired ? "/login?returnTo=" + encodeURIComponent(path) : ""),
  );
}
export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  method = "GET",
  data?: unknown,
  version?: number,
  signal?: AbortSignal,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET") headers["X-Plant-Request"] = "1";
  if (data !== undefined) headers["Content-Type"] = "application/json";
  if (version) headers["X-Plant-Version"] = String(version);
  const res = await fetch("/api/v1" + path, {
    method,
    headers,
    body: JSON.stringify(data),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(12000)])
      : AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (res.status === 401 && path !== "/auth/login") leave(true);
  const value =
    res.status === 204 ? undefined : await res.json().catch(() => ({}));
  if (!res.ok)
    throw new ApiError(
      value.code || "UNAVAILABLE",
      res.status,
      value.fields,
      Number(res.headers.get("retry-after")),
    );
  return schema.parse(value);
}
export function reason(e: unknown) {
  return "errors." + (e instanceof ApiError ? e.code : "UNAVAILABLE");
}
