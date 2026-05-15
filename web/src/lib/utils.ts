import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

/** shadcn-style className helper. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Resolve a stored image filename to a usable URL.
 *
 * Legacy stored these in inconsistent forms:
 *   "uploads/product_<uuid>.jpg"   <- product images (legacy api/recommendation.py:101)
 *   "blog_<uuid>.jpg"              <- blog featured images (bare; legacy blog/routes.py:46)
 *   "<uuid>.jpg"                   <- scan analyses (bare; legacy scan/routes.py:69)
 *   "images/products/balm.jpg"     <- seeded product images (relative to legacy /static/)
 *
 * Anything that already starts with "uploads/" or "images/" is treated as
 * relative to legacy /static/, otherwise we prepend "uploads/" since that's
 * where new uploads land via the FastAPI StaticFiles mount.
 */
export function imageUrl(filename: string | null | undefined): string | null {
  if (!filename) return null;
  if (filename.startsWith("http://") || filename.startsWith("https://")) return filename;
  if (filename.startsWith("uploads/")) {
    return `${API_BASE_URL}/${filename}`;
  }
  if (filename.startsWith("images/")) {
    // seeded images — the legacy app served these from /static/images/...
    // For now reference them at /uploads/images/... if the user copies them in,
    // or use a relative public/ path. Returning null lets the caller render a fallback.
    return `${API_BASE_URL}/uploads/${filename}`;
  }
  return `${API_BASE_URL}/uploads/${filename}`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "MMM d, yyyy");
}

export function formatRelative(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? new Date(value) : value;
  return formatDistanceToNow(date, { addSuffix: true });
}

/** Strip HTML tags and truncate. Used in blog list excerpts. */
export function stripHtml(html: string, maxLen = 150): string {
  const text = html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen).trimEnd() + "…";
}
