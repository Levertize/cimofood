import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createOrder } from "@/lib/store-repo";
import { buildWhatsAppOrderUrl } from "@/lib/pricing";

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "create-order",
    limit: 8,
    windowMs: 10 * 60_000,
    message:
      "Terlalu banyak pembuatan pesanan dari jaringan ini. Silakan tunggu beberapa menit.",
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { order, settings } = await createOrder(body);
    const whatsappUrl = buildWhatsAppOrderUrl(order, settings.admin_whatsapp);
    return NextResponse.json({ order, whatsappUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal membuat pesanan." },
      { status: 400 }
    );
  }
}
