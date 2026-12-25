import { Capacitor } from "@capacitor/core";

export const TOKEN_STORAGE_KEY = "infrascan_token";
export const USER_STORAGE_KEY = "infrascan_user";

function normalizeUrl(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/\/+$/, "");
}

function isLoopbackHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1";
}

export function getBackendUrl(): string {
  const envUrl = normalizeUrl(
    import.meta.env.VITE_API_URL || import.meta.env.VITE_INFRASCAN_BACKEND_URL
  );

  const isNative =
    Capacitor.isNativePlatform() ||
    (typeof window !== "undefined" && window.location.protocol === "capacitor:");

  if (isNative) {
    if (envUrl && !envUrl.includes("localhost") && !envUrl.includes("127.0.0.1")) {
      return envUrl;
    }
    return envUrl || "http://10.0.2.2:5000";
  }

  // If an explicit backend URL is configured at build time, always use it
  if (envUrl) {
    return envUrl;
  }

  // Local browser development fallback
  if (typeof window !== "undefined" && window.location.hostname) {
    const host = window.location.hostname;
    if (isLoopbackHost(host)) {
      return `http://${host}:5000`;
    }
    // Same-origin fallback when frontend and backend are served together
    return window.location.origin;
  }

  return "";
}

export function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getBackendHealthUrl(): string {
  return `${getBackendUrl()}/health`;
}

const RETRYABLE_GATEWAY_STATUSES = new Set([502, 503, 504]);

export async function fetchWithWakeupRetry(
  url: string,
  init: RequestInit = {},
  maxRetries = 3
): Promise<Response> {
  const retryDelaysMs = [3500, 6000, 9000];
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, init);
      if (
        RETRYABLE_GATEWAY_STATUSES.has(response.status) &&
        attempt < maxRetries
      ) {
        const delay = retryDelaysMs[attempt] ?? 6000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt >= maxRetries) {
        throw err;
      }
      // Ping /health quietly to help wake a sleeping Render instance before retrying
      try {
        await fetch(getBackendHealthUrl(), { method: "GET", cache: "no-store" });
      } catch {
        // Ignore wakeup probe error; wait before next attempt
      }
      const delay = retryDelaysMs[attempt] ?? 6000;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Failed to fetch");
}

export async function checkBackendHealth(): Promise<{
  ok: boolean;
  url: string;
  status?: number;
  message: string;
}> {
  const url = getBackendHealthUrl();

  try {
    const response = await fetch(url, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        ok: false,
        url,
        status: response.status,
        message: `Backend service responded with HTTP ${response.status}. Please try again shortly.`,
      };
    }

    return {
      ok: true,
      url,
      status: response.status,
      message: "Backend is reachable.",
    };
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Failed to fetch";

    return {
      ok: false,
      url,
      message: `Unable to reach the detection backend right now. If the server was sleeping, it may take 15–30 seconds to wake up — please retry. (${detail})`,
    };
  }
}

export const BACKEND_URL = getBackendUrl();
