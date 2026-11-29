export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://zero-context-ecru.vercel.app"
).replace(/\/$/, "");

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
}

export interface KeySummary {
  id: string;
  name: string;
  key_prefix: string;
  revoked: boolean;
  last_used_at: string | null;
  created_at: string;
}

export interface CreateKeyResponse {
  id: string;
  name: string;
  key_prefix: string;
  api_key: string;
  created_at: string;
}

export interface MemoryItem {
  id: string;
  text: string;
  user_id: string | null;
  session_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DailyMemoryCount {
  date: string;
  count: number;
}

export interface DashboardOverview {
  total_memories: number;
  active_keys: number;
  revoked_keys: number;
  memories_by_day: DailyMemoryCount[];
  recent_memories: MemoryItem[];
}

const AUTH_COOKIE_NAME = "zero_context_auth";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function getStoredAuth(): AuthResponse | null {
  if (typeof document === "undefined") return null;
  const prefix = `${AUTH_COOKIE_NAME}=`;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(prefix));
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match.slice(prefix.length))) as AuthResponse;
  } catch {
    return null;
  }
}

export function saveAuth(auth: AuthResponse): void {
  if (typeof document === "undefined") return;
  const value = encodeURIComponent(JSON.stringify(auth));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${AUTH_COOKIE_NAME}=${value}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function clearAuth(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { detail?: string | Array<{ msg?: string }> };
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      }
    } catch {
      // ignore JSON parse error
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export function registerAccount(
  email: string,
  password: string
): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function loginAccount(
  email: string,
  password: string
): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function listApiKeys(token: string): Promise<KeySummary[]> {
  return request<KeySummary[]>("/keys", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function createApiKey(
  token: string,
  name: string
): Promise<CreateKeyResponse> {
  return request<CreateKeyResponse>("/keys", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name }),
  });
}

export function revokeApiKey(token: string, keyId: string): Promise<void> {
  return request<void>(`/keys/${encodeURIComponent(keyId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function getDashboardOverview(
  token: string
): Promise<DashboardOverview> {
  return request<DashboardOverview>("/dashboard/overview", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function deleteDashboardMemory(
  token: string,
  memoryId: string
): Promise<void> {
  return request<void>(`/dashboard/memories/${encodeURIComponent(memoryId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
}
