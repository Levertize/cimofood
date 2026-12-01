import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { confirmOrderReceipt } from "@/lib/store-repo";

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "confirm-receipt",
    limit: 10,
    windowMs: 5 * 60_000,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { order } = await confirmOrderReceipt({
      orderCode: body.orderCode,
      whatsapp: body.whatsapp,
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal mengonfirmasi penerimaan pesanan." },
      { status: 400 }
    );
  }
}
