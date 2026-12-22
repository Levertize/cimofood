import { NextResponse } from "next/server";
import { getAuthenticatedUser, listUserOrders } from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk untuk melihat daftar pesanan akunmu." },
        { status: 401 }
      );
    }

    const { orders, settings } = await listUserOrders(user.id);
    return NextResponse.json({
      orders,
      paymentInfo: {
        bank_info: settings.bank_info,
        qris_image_url: settings.qris_image_url,
        admin_whatsapp: settings.admin_whatsapp,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memuat pesanan akun." },
      { status: 500 }
    );
  }
}
