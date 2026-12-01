import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { signInAdmin, signOutAdmin } from "@/lib/store-repo";

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "admin-login",
    limit: 6,
    windowMs: 15 * 60_000,
    message:
      "Terlalu banyak percobaan login admin. Tunggu 15 menit sebelum mencoba lagi.",
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    if (String(body?.website || "").trim()) {
      return NextResponse.json(
        { error: "Permintaan login ditolak." },
        { status: 400 }
      );
    }
    const session = await signInAdmin(body);
    return NextResponse.json({ session });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal masuk ke dasbor admin." },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  await signOutAdmin();
  return NextResponse.json({ ok: true });
}
