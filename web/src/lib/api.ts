import axios, { AxiosError, AxiosInstance } from "axios";
import { toast } from "sonner";
import { clearToken, getToken } from "./auth-storage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60_000,
});

// Attach JWT to every outbound request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Toast on common error statuses, redirect to /login on 401
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string }>) => {
    const status = error.response?.status;
    const detail =
      (typeof error.response?.data === "object" && error.response?.data?.detail) ||
      error.message ||
      "Something went wrong.";

    if (status === 401) {
      // Token missing or expired
      clearToken();
      // Don't toast on /auth/me probes (used by useAuth on bootstrap)
      if (!error.config?.url?.endsWith("/auth/me")) {
        toast.error(detail);
        // Hard redirect so all React Query caches invalidate cleanly
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
      }
    } else if (status === 403) {
      toast.error(detail);
    } else if (status === 413) {
      toast.error(
        "File too large. Maximum allowed size is 5 MB. Please choose a smaller image.",
      );
    } else if (status && status >= 500) {
      toast.error("Server error — please try again later.");
    }
    return Promise.reject(error);
  },
);

/** Extract a user-readable error message from an axios error, preserving the
 *  exact backend `detail` string when present (so legacy error copy reaches the UI). */
export function errorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === "object") {
      const d = (data as { detail?: unknown }).detail;
      if (typeof d === "string") return d;
      if (Array.isArray(d) && d.length > 0) {
        // Pydantic validation error shape: [{loc, msg, type, ...}, ...]
        const first = d[0] as { msg?: string };
        if (first?.msg) return first.msg;
      }
    }
    return error.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}
