import createClient from "openapi-fetch";
import type { paths } from "../types/api";
import { readApiBaseUrl } from "./env";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
  meta?: {
    current_page: number;
    per_page: number;
    total: number;
  };
}

export function createPlatformApiClient(baseUrl?: string) {
  return createClient<paths>({
    baseUrl: baseUrl ?? readApiBaseUrl(),
    credentials: "include",
  });
}

export function buildPlatformHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function platformRequest<T>(
  path: string,
  init: RequestInit = {},
  token?: string | null,
  baseUrl?: string,
): Promise<ApiEnvelope<T>> {
  const url = `${(baseUrl ?? readApiBaseUrl()).replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      ...buildPlatformHeaders(token),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !body?.success) {
    throw new Error(body?.message || `Permintaan gagal (HTTP ${res.status})`);
  }
  return body;
}
