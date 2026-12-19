import createClient from "openapi-fetch";
import type { paths } from "../types/api";
import { readApiBaseUrl } from "./env";

export function createPlatformApiClient(baseUrl?: string) {
  return createClient<paths>({
    baseUrl: baseUrl ?? readApiBaseUrl(),
    credentials: "include",
  });
}
