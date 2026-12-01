import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { syncMidtransPaymentStatus } from "@/lib/store-repo";

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "midtrans-status",
    limit: 20,
    windowMs: 5 * 60_000,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const result = await syncMidtransPaymentStatus({
      orderCode: body.orderCode,
      whatsapp: body.whatsapp,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memeriksa status pembayaran Midtrans." },
      { status: 400 }
    );
  }
}
