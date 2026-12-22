import { NextResponse } from "next/server";
import {
  createVariant,
  deleteVariant,
  getAdminCatalogData,
  getAuthenticatedAdmin,
  updateProduct,
  updateVariant,
} from "@/lib/store-repo";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }
  try {
    const data = await getAdminCatalogData();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }
  try {
    const body = await request.json();
    if (!body.productId) {
      return NextResponse.json(
        { error: "ID produk wajib disertakan." },
        { status: 400 }
      );
    }
    const variant = await createVariant(body.productId, body);
    return NextResponse.json({ variant }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menambah ukuran baru." },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }
  try {
    const body = await request.json();
    if (body.productId) {
      const product = await updateProduct(body.productId, body);
      return NextResponse.json({ product });
    }
    if (!body.variantId) {
      return NextResponse.json(
        { error: "ID produk atau ID varian wajib disertakan." },
        { status: 400 }
      );
    }
    const variant = await updateVariant(body.variantId, body);
    return NextResponse.json({ variant });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }
  try {
    const url = new URL(request.url);
    let variantId = String(url.searchParams.get("variantId") || "").trim();

    if (!variantId) {
      const body = await request.json().catch(() => ({}));
      variantId = String(body?.variantId || "").trim();
    }

    if (!variantId) {
      return NextResponse.json(
        { error: "ID ukuran wajib disertakan." },
        { status: 400 }
      );
    }

    const result = await deleteVariant(variantId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghapus ukuran." },
      { status: 400 }
    );
  }
}
