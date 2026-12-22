import { NextResponse } from "next/server";
import { createOrder } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const body = await request.json();
    const { order, settings } = await createOrder(body);
    return NextResponse.json(
      {
        order,
        paymentInfo: {
          bank_info: settings.bank_info,
          qris_image_url: settings.qris_image_url,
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
