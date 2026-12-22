import { NextResponse } from "next/server";
import { registerCustomer } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await registerCustomer({
      fullName: body.fullName,
      email: body.email,
      whatsapp: body.whatsapp,
      password: body.password,
      defaultAddress: body.defaultAddress,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal mendaftarkan akun baru." },
      { status: 400 }
    );
  }
}
