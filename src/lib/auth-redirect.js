/**
 * Ensures post-auth redirect paths stay strictly internal to prevent open redirects.
 */
export function sanitizeNextPath(rawNext, fallback = "/") {
  const value = String(rawNext || "").trim();
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }
  if (value.startsWith("/masuk") || value.startsWith("/daftar")) {
    return fallback;
  }
  return value;
}
