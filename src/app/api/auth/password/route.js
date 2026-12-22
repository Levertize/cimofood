import { NextResponse } from "next/server";
import { changeCustomerPassword } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await changeCustomerPassword({
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui kata sandi." },
      { status: 400 }
    );
  }
}
