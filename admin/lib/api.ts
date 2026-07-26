// Minimal API client for the admin panel (Unit 5).
// The backend runs on port 3000 with CORS origin "*", so cross-origin
// fetches from this Next.js app (port 3001) work in dev without a proxy.
export const API_BASE = "http://localhost:3000";

const TOKEN_KEY = "noal_admin_token";

// Token storage choice: localStorage. Fine for this MVP dev setup — the
// panel is a local tool; revisit (httpOnly cookies) before real deployment.
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Fetch wrapper: attaches the stored token as a Bearer header and throws
// ApiError (with the backend's message when available) on non-2xx responses.
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.message === "string") message = body.message;
      else if (Array.isArray(body?.message)) message = body.message.join(", ");
    } catch {
      // Non-JSON error body — keep the generic message.
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}