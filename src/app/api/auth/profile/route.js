import { NextResponse } from "next/server";
import { getAuthenticatedUser, updateCustomerProfile } from "@/lib/store-repo";

export async function PATCH(request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk mengubah profil." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const result = await updateCustomerProfile(user.id, {
      fullName: body.fullName,
      whatsapp: body.whatsapp,
      defaultAddress: body.defaultAddress,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui profil." },
      { status: 400 }
    );
  }
}
