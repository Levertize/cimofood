import { NextResponse } from "next/server";
import { createOrder } from "@/lib/store-repo";
import { buildWhatsAppOrderUrl } from "@/lib/pricing";

export async function POST(request) {
  try {
    const body = await request.json();
    const { order, settings } = await createOrder(body);
    const whatsappUrl = buildWhatsAppOrderUrl(order, settings.admin_whatsapp);
    return NextResponse.json(
      {
        order,
        whatsappUrl,
        paymentInfo: {
          bank_info: settings.bank_info,
          qris_image_url: settings.qris_image_url,
          admin_whatsapp: settings.admin_whatsapp,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal membuat pesanan." },
      { status: 400 }
    );
  }
}
