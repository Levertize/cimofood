import { NextResponse } from "next/server";
import { cancelOrderByBuyer } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const body = await request.json();
    const { order } = await cancelOrderByBuyer({
      orderCode: body.orderCode,
      whatsapp: body.whatsapp,
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal membatalkan pesanan." },
      { status: 400 }
    );
  }
}
