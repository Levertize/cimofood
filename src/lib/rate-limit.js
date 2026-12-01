const buckets = new Map();
const MAX_BUCKETS = 1000;

function pruneExpiredBuckets(now, maxWindowMs) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, timestamps] of buckets.entries()) {
    const active = timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      buckets.set(key, active);
    }
  }
}

export function extractClientIp(request) {
  const headers = request?.headers;
  if (!headers || typeof headers.get !== "function") return "local";

  const netlifyIp = headers.get("x-nf-client-connection-ip");
  if (netlifyIp) return netlifyIp.trim();

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  return "local";
}

export function checkRateLimit(
  ip,
  { bucket = "default", limit = 10, windowMs = 60_000, now = Date.now() } = {}
) {
  const key = `${bucket}:${ip || "local"}`;
  pruneExpiredBuckets(now, Math.max(windowMs, 15 * 60_000));

  const prev = buckets.get(key) || [];
  const active = prev.filter((ts) => now - ts < windowMs);

  if (active.length >= limit) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(now);
  buckets.set(key, active);
  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    retryAfterSeconds: 0,
  };
}

export function enforceRateLimit(
  request,
  {
    bucket,
    limit,
    windowMs,
    message = "Terlalu banyak permintaan dalam waktu singkat. Coba lagi beberapa saat.",
  }
) {
  const ip = extractClientIp(request);
  const res = checkRateLimit(ip, { bucket, limit, windowMs });
  if (res.allowed) return null;

  return Response.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(res.retryAfterSeconds),
      },
    }
  );
}
