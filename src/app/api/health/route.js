import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { checkDatabaseHealth } from "@/lib/store-repo";
import { cleanEnvValue, isRealEnvValue } from "@/lib/supabase/config";

export async function GET(request) {
  const limited = enforceRateLimit(request, {
    bucket: "health",
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return limited;

  const cronSecret = cleanEnvValue(process.env.CRON_SECRET);
  if (isRealEnvValue(cronSecret)) {
    const authHeader = request.headers.get("authorization") || "";
    const querySecret = new URL(request.url).searchParams.get("secret") || "";
    if (authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return NextResponse.json({ error: "Akses tidak diizinkan." }, { status: 401 });
    }
  }

  try {
    const health = await checkDatabaseHealth();
    return NextResponse.json(health, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Pemeriksaan koneksi database gagal." },
      { status: 503 }
    );
  }
}
