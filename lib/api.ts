// Thin client for the Gulsera Laravel API (Sanctum SPA cookies).

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");
const ORIGIN = API_URL.replace(/\/api\/v1$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string[]> = {}) { super(message); }
}

function xsrf(): string {
  const m = typeof document !== "undefined" ? document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/) : null;
  return m ? decodeURIComponent(m[1]) : "";
}

let csrfReady = false;
async function ensureCsrf() {
  if (csrfReady && xsrf()) return;
  await fetch(`${ORIGIN}/sanctum/csrf-cookie`, { credentials: "include" });
  csrfReady = true;
}

export async function api<T = unknown>(method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  if (method !== "GET") await ensureCsrf();
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    headers: { Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(method !== "GET" ? { "X-XSRF-TOKEN": xsrf() } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fields = (data.errors ?? {}) as Record<string, string[]>;
    const first = Object.values(fields)[0]?.[0];
    throw new ApiError(res.status, first ?? data.message ?? "Something went wrong. Try again.", fields);
  }
  return data as T;
}

export const get = <T,>(p: string) => api<T>("GET", p);
export const post = <T,>(p: string, b?: unknown) => api<T>("POST", p, b ?? {});
export const patchApi = <T,>(p: string, b: unknown) => api<T>("PATCH", p, b);
export const del = <T,>(p: string) => api<T>("DELETE", p);

/** Upload one image. Returns its public address. */
export async function upload(body: FormData): Promise<{ url: string }> {
  await ensureCsrf();
  const res = await fetch(`${API_URL}/uploads`, { method: "POST", credentials: "include", headers: { Accept: "application/json", "X-XSRF-TOKEN": xsrf() }, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const msg = data.message ?? "The photo could not be uploaded."; window.dispatchEvent(new CustomEvent("gs-api-error", { detail: msg })); throw new ApiError(res.status, msg); }
  return data;
}
