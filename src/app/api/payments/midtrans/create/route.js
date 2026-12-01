import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createMidtransPaymentSession } from "@/lib/store-repo";
import { getSiteUrl } from "@/lib/supabase/config";

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "midtrans-create",
    limit: 10,
    windowMs: 10 * 60_000,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const requestOrigin = new URL(request.url).origin;
    const originUrl = getSiteUrl(requestOrigin);
    const session = await createMidtransPaymentSession({
      orderCode: body.orderCode,
      whatsapp: body.whatsapp,
      forceNew: Boolean(body.forceNew),
      originUrl,
    });
    return NextResponse.json(session);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal membuat sesi pembayaran Midtrans." },
      { status: 400 }
    );
  }
}
