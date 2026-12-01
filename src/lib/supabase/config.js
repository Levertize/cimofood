const PLACEHOLDER_PATTERNS = [
  /^your[-_]/i,
  /^sb-mid-(client|server)-your-/i,
  /^admin@email-kamu\.com$/i,
  /^admin@example\.com$/i,
  /^https?:\/\/your-project-id\.supabase\.co/i,
  /^123456:ABC-DEF/i,
];

export function cleanEnvValue(rawValue) {
  return String(rawValue || "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

export function isRealEnvValue(rawValue) {
  const cleaned = cleanEnvValue(rawValue);
  if (!cleaned) return false;
  return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(cleaned));
}

export function normalizeSupabaseUrl(rawUrl) {
  const cleaned = cleanEnvValue(rawUrl);
  if (!isRealEnvValue(cleaned)) return "";
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.origin;
  } catch {
    return "";
  }
}

export function isSupabaseConfigured() {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return Boolean(
    url &&
      isRealEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
      isRealEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function isHostedEnvironment() {
  return Boolean(
    process.env.NETLIFY ||
      process.env.VERCEL ||
      process.env.CF_PAGES ||
      process.env.RENDER ||
      process.env.RAILWAY_ENVIRONMENT
  );
}

export function isPreviewAuthAllowed() {
  return process.env.NODE_ENV === "development" && !isHostedEnvironment();
}

export function isLocalReadFallbackAllowed() {
  if (isPreviewAuthAllowed()) return true;
  // Izinkan prerender lokal sebelum hosting, tetapi blokir di server cloud dan runtime production.
  return (
    process.env.NEXT_PHASE === "phase-production-build" &&
    !isHostedEnvironment()
  );
}

export function assertLocalPreviewAllowed(contextLabel = "operasi") {
  if (!isPreviewAuthAllowed()) {
    throw new Error(
      `Konfigurasi Supabase belum lengkap untuk menjalankan ${contextLabel} di mode production. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY.`
    );
  }
}

export function getSiteUrl(fallbackOrigin = "") {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.URL,
    process.env.DEPLOY_PRIME_URL,
    fallbackOrigin,
    "http://localhost:3000",
  ];

  for (const raw of candidates) {
    const cleaned = cleanEnvValue(raw);
    if (!cleaned || !isRealEnvValue(cleaned)) continue;
    try {
      const parsed = new URL(cleaned);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      continue;
    }
  }

  return "http://localhost:3000";
}
