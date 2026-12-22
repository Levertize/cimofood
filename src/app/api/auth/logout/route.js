import { NextResponse } from "next/server";
import { signOutCustomer } from "@/lib/store-repo";

export async function POST() {
  await signOutCustomer();
  return NextResponse.json({ ok: true });
}
