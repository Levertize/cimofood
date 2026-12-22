import { NextResponse } from "next/server";
import { confirmOrderReceipt, getAuthenticatedUser } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const user = await getAuthenticatedUser();
    const body = await request.json();
    const { order } = await confirmOrderReceipt({
      orderCode: body.orderCode,
      whatsapp: body.whatsapp,
      userId: user?.id || null,
    });
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal mengonfirmasi penerimaan pesanan." },
      { status: 400 }
    );
  }
}
