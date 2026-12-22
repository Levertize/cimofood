import { NextResponse } from "next/server";
import { signInCustomer } from "@/lib/store-repo";

export async function POST(request) {
  try {
    const body = await request.json();
    const result = await signInCustomer({
      email: body.email,
      password: body.password,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Email atau kata sandi salah." },
      { status: 401 }
    );
  }
}
