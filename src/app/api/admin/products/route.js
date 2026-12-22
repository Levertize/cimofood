import { NextResponse } from "next/server";
import {
  createProduct,
  deleteProduct,
  getAdminCatalogData,
  getAuthenticatedAdmin,
  updateProduct,
} from "@/lib/store-repo";

async function extractOptionalImageFile(formData) {
  const candidate = formData.get("image") || formData.get("file");
  if (!candidate || typeof candidate === "string") return null;
  if (typeof candidate.size === "number" && candidate.size === 0) return null;
  const arrayBuffer = await candidate.arrayBuffer();
  if (!arrayBuffer || arrayBuffer.byteLength === 0) return null;
  return {
    fileBuffer: Buffer.from(arrayBuffer),
    fileName: candidate.name || "product.jpg",
    mimeType: candidate.type,
  };
}

function parseBooleanField(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return fallback;
}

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
    const contentType = request.headers.get("content-type") || "";
    let payload;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const variantsRaw = String(formData.get("variants") || "[]");
      let variants = [];
      try {
        variants = JSON.parse(variantsRaw);
      } catch {
        return NextResponse.json(
          { error: "Format daftar ukuran tidak valid." },
          { status: 400 }
        );
      }

      const imageFile = await extractOptionalImageFile(formData);
      payload = {
        name: String(formData.get("name") || ""),
        category: String(formData.get("category") || "varian"),
        description: String(formData.get("description") || ""),
        is_active: parseBooleanField(formData.get("is_active"), true),
        image_url: String(formData.get("image_url") || ""),
        variants,
        imageFile,
      };
    } else {
      const body = await request.json();
      payload = {
        name: body.name,
        category: body.category,
        description: body.description,
        is_active: body.is_active,
        image_url: body.image_url,
        variants: body.variants,
      };
    }

    const product = await createProduct(payload);
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menambah produk baru." },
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
    const contentType = request.headers.get("content-type") || "";
    let productId = "";
    let payload = {};

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      productId = String(formData.get("productId") || "").trim();
      const imageFile = await extractOptionalImageFile(formData);

      payload = {
        ...(formData.has("name") ? { name: String(formData.get("name") || "") } : {}),
        ...(formData.has("category")
          ? { category: String(formData.get("category") || "varian") }
          : {}),
        ...(formData.has("description")
          ? { description: String(formData.get("description") || "") }
          : {}),
        ...(formData.has("is_active")
          ? { is_active: parseBooleanField(formData.get("is_active"), true) }
          : {}),
        ...(formData.has("removeImage")
          ? { removeImage: parseBooleanField(formData.get("removeImage"), false) }
          : {}),
        ...(imageFile ? { imageFile } : {}),
      };
    } else {
      const body = await request.json();
      productId = String(body.productId || "").trim();
      payload = body;
    }

    if (!productId) {
      return NextResponse.json(
        { error: "ID produk wajib disertakan." },
        { status: 400 }
      );
    }

    const product = await updateProduct(productId, payload);
    return NextResponse.json({ product });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal memperbarui produk." },
      { status: 400 }
    );
  }
}

export async function DELETE(request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    let productId = String(url.searchParams.get("productId") || "").trim();

    if (!productId) {
      const body = await request.json().catch(() => ({}));
      productId = String(body?.productId || "").trim();
    }

    if (!productId) {
      return NextResponse.json(
        { error: "ID produk wajib disertakan." },
        { status: 400 }
      );
    }

    const result = await deleteProduct(productId);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Gagal menghapus produk." },
      { status: 400 }
    );
  }
}
