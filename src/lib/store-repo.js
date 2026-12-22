import fs from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import {
  COURIERS,
  DEFAULT_PRODUCT_IMAGE_URL,
  DEFAULT_QRIS_IMAGE_URL,
  INITIAL_PRODUCTS,
  INITIAL_SITE_SETTINGS,
  ORDER_STATUS_META,
  PAYMENT_DEADLINE_HOURS,
  isUnpaidOrderStatus,
} from "./constants";
import { generateOrderCode, normalizeWhatsapp } from "./pricing";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "./supabase/server";
import {
  cleanEnvValue,
  isRealEnvValue,
  isSupabaseConfigured,
} from "./supabase/config";
import {
  removeStorageObjectQuietly,
  resolveOrderMediaUrls,
  uploadImageToBucket,
  validateImageUpload,
} from "./media-storage";
import {
  createMidtransSnapTransaction,
  extractMidtransReference,
  fetchMidtransTransactionStatus,
  formatMidtransPaymentMethod,
  getMidtransConfig,
  isMidtransClosedAttemptStatus,
  isMidtransPaidStatus,
  verifyMidtransSignature,
} from "./midtrans";

export { isSupabaseConfigured };

async function enrichOrderWithMedia(admin, row) {
  if (!row) return null;
  const { order_items, ...rest } = row;
  const mediaUrls = await resolveOrderMediaUrls(admin, row);
  return {
    ...rest,
    items: order_items || rest.items || [],
    ...mediaUrls,
  };
}

const LOCAL_DB_PATH = path.join(process.cwd(), ".local-data.json");
const PREVIEW_COOKIE = "cimofood_preview_admin";
const PAYMENT_DEADLINE_MS = PAYMENT_DEADLINE_HOURS * 60 * 60 * 1000;
const AUTO_EXPIRE_CANCEL_REASON =
  "Otomatis dibatalkan karena melewati batas waktu pembayaran 24 jam.";
let memoryFallbackDb = null;

function isOrderPaymentExpired(order) {
  if (!order) return false;
  if (!isUnpaidOrderStatus(order.status)) return false;
  if (order.payment_proof_url) return false;
  if (order.payment_method === "cod_tunai") return false;
  const expiresAt = order.payment_expires_at
    ? new Date(order.payment_expires_at).getTime()
    : order.created_at
    ? new Date(order.created_at).getTime() + PAYMENT_DEADLINE_MS
    : 0;
  return expiresAt > 0 && expiresAt <= Date.now();
}

function expireOverdueLocalOrders(db) {
  let changed = false;
  const nowIso = new Date().toISOString();
  for (const order of db.orders || []) {
    if (!isOrderPaymentExpired(order)) continue;
    adjustLocalStock(
      db.products,
      (order.items || []).map((it) => ({
        variantId: it.variant_id,
        delta: Number(it.quantity || 0),
        label: `${it.product_name} (${it.size_label})`,
      }))
    );
    order.status = "dibatalkan";
    order.cancel_reason = AUTO_EXPIRE_CANCEL_REASON;
    order.payment_expires_at = null;
    order.updated_at = nowIso;
    changed = true;
  }
  return changed;
}

async function expireOverdueSupabaseOrders(admin, onlyOrderId = null) {
  const nowIso = new Date().toISOString();
  let query = admin
    .from("orders")
    .select("id, status, payment_method, payment_proof_url, payment_expires_at, created_at, order_items(*)")
    .in("status", ["menunggu_pembayaran", "menunggu_konfirmasi"])
    .is("payment_proof_url", null);

  if (onlyOrderId) {
    query = query.eq("id", onlyOrderId);
  }

  const { data: candidates, error } = await query;
  if (error || !Array.isArray(candidates) || candidates.length === 0) {
    return 0;
  }

  let expiredCount = 0;
  for (const row of candidates) {
    if (!isOrderPaymentExpired(row)) continue;

    // Conditional update prevents double-restock across concurrent requests.
    const { data: flipped, error: flipErr } = await admin
      .from("orders")
      .update({
        status: "dibatalkan",
        cancel_reason: AUTO_EXPIRE_CANCEL_REASON,
        payment_expires_at: null,
        updated_at: nowIso,
      })
      .eq("id", row.id)
      .eq("status", row.status)
      .is("payment_proof_url", null)
      .select("id")
      .maybeSingle();

    if (flipErr || !flipped) continue;

    try {
      await adjustSupabaseStock(
        admin,
        (row.order_items || []).map((it) => ({
          variantId: it.variant_id,
          delta: Number(it.quantity || 0),
          label: `${it.product_name} (${it.size_label})`,
        }))
      );
    } catch {
      // Tetap biarkan status dibatalkan bila varian sudah dihapus admin
    }
    expiredCount += 1;
  }

  return expiredCount;
}

export function getAllowedAdminEmails() {
  return String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => cleanEnvValue(item).toLowerCase())
    .filter((item) => isRealEnvValue(item));
}

function isAuthorizedAdminUser(user) {
  if (!user) return false;
  if (user.app_metadata?.role === "admin") return true;
  const allowed = getAllowedAdminEmails();
  if (allowed.length === 0) return false;
  return allowed.includes(String(user.email || "").trim().toLowerCase());
}

async function readLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    const defaultImgMap = new Map(
      INITIAL_PRODUCTS.map((p) => [p.id, p.image_url])
    );
    if (Array.isArray(parsed.products)) {
      parsed.products = parsed.products.map((p) => {
        const freshImg = defaultImgMap.get(p.id);
        if (
          freshImg &&
          p.image_url === "/placeholders/product-placeholder.svg" &&
          freshImg !== "/placeholders/product-placeholder.svg"
        ) {
          return { ...p, image_url: freshImg };
        }
        return p;
      });
    }
    memoryFallbackDb = parsed;
    return parsed;
  } catch {
    if (memoryFallbackDb) return memoryFallbackDb;
    const seeded = {
      products: structuredClone(INITIAL_PRODUCTS),
      orders: [],
      settings: structuredClone(INITIAL_SITE_SETTINGS),
    };
    await writeLocalDb(seeded);
    return seeded;
  }
}

async function writeLocalDb(data) {
  memoryFallbackDb = data;
  try {
    await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // Gunakan fallback memori jika direktori server bersifat read-only
  }
}

function isSupabaseNetworkError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("fetch failed") ||
    msg.includes("enotfound") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout")
  );
}

function normalizeVariant(v) {
  const stockQty =
    v.stock_qty !== undefined && v.stock_qty !== null
      ? Math.max(0, Math.round(Number(v.stock_qty)))
      : v.is_available
      ? 20
      : 0;
  return {
    ...v,
    stock_qty: stockQty,
    is_available: stockQty > 0,
  };
}

function normalizeProduct(p) {
  return {
    ...p,
    variants: (p.variants || []).map(normalizeVariant),
  };
}

function adjustLocalStock(products, adjustments) {
  const variantLookup = new Map();
  for (const prod of products) {
    for (const v of prod.variants || []) {
      const normalized = normalizeVariant(v);
      v.stock_qty = normalized.stock_qty;
      v.is_available = normalized.is_available;
      variantLookup.set(v.id, v);
    }
  }

  for (const entry of adjustments) {
    if (!entry.variantId || !entry.delta) continue;
    const target = variantLookup.get(entry.variantId);
    if (!target) {
      if (entry.delta < 0) {
        throw new Error(`${entry.label || "Varian produk"} tidak ditemukan.`);
      }
      continue;
    }
    if (entry.delta < 0 && target.stock_qty < Math.abs(entry.delta)) {
      throw new Error(
        target.stock_qty <= 0
          ? `${entry.label || "Produk ini"} sedang habis.`
          : `Stok ${entry.label || "produk ini"} hanya tersisa ${target.stock_qty}.`
      );
    }
  }

  for (const entry of adjustments) {
    if (!entry.variantId || !entry.delta) continue;
    const target = variantLookup.get(entry.variantId);
    if (!target) continue;
    const nextQty = Math.max(0, target.stock_qty + entry.delta);
    target.stock_qty = nextQty;
    target.is_available = nextQty > 0;
  }
}

async function adjustSupabaseStock(admin, adjustments) {
  const applied = [];

  async function rollback() {
    for (let i = applied.length - 1; i >= 0; i--) {
      const item = applied[i];
      const reverseDelta = -item.delta;
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: row } = await admin
          .from("product_variants")
          .select("id, stock_qty")
          .eq("id", item.variantId)
          .maybeSingle();
        if (!row) break;
        const currentQty = Math.max(0, Math.round(Number(row.stock_qty ?? 0)));
        const nextQty = Math.max(0, currentQty + reverseDelta);
        const { data: updated } = await admin
          .from("product_variants")
          .update({ stock_qty: nextQty, is_available: nextQty > 0 })
          .eq("id", item.variantId)
          .eq("stock_qty", row.stock_qty)
          .select("id")
          .maybeSingle();
        if (updated) break;
      }
    }
  }

  for (const entry of adjustments) {
    if (!entry.variantId || !entry.delta) continue;

    let done = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data: row, error: fetchErr } = await admin
        .from("product_variants")
        .select("id, stock_qty, is_available")
        .eq("id", entry.variantId)
        .maybeSingle();

      if (fetchErr) {
        await rollback();
        throw new Error(fetchErr.message);
      }

      if (!row) {
        if (entry.delta < 0) {
          await rollback();
          throw new Error(`${entry.label || "Varian produk"} tidak ditemukan.`);
        }
        done = true;
        break;
      }

      const currentQty =
        row.stock_qty !== undefined && row.stock_qty !== null
          ? Math.max(0, Math.round(Number(row.stock_qty)))
          : row.is_available
          ? 20
          : 0;

      if (entry.delta < 0 && currentQty < Math.abs(entry.delta)) {
        await rollback();
        throw new Error(
          currentQty <= 0
            ? `${entry.label || "Produk ini"} sedang habis.`
            : `Stok ${entry.label || "produk ini"} hanya tersisa ${currentQty}.`
        );
      }

      const nextQty = Math.max(0, currentQty + entry.delta);
      const { data: updated, error: updateErr } = await admin
        .from("product_variants")
        .update({ stock_qty: nextQty, is_available: nextQty > 0 })
        .eq("id", entry.variantId)
        .eq("stock_qty", currentQty)
        .select("id, stock_qty")
        .maybeSingle();

      if (updateErr) {
        await rollback();
        throw new Error(updateErr.message);
      }

      if (updated) {
        applied.push({ variantId: entry.variantId, delta: entry.delta });
        done = true;
        break;
      }
    }

    if (!done) {
      await rollback();
      throw new Error(
        `Stok ${entry.label || "produk"} baru saja berubah. Muat ulang halaman lalu coba lagi.`
      );
    }
  }

  return rollback;
}

export async function getCatalogData() {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const products = db.products
      .filter((p) => p.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(normalizeProduct);
    return { products, isPreviewMode: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: products, error: prodError } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (prodError) throw new Error(prodError.message);

    const { data: variants, error: varError } = await supabase
      .from("product_variants")
      .select("*")
      .order("weight_grams", { ascending: true });

    if (varError) throw new Error(varError.message);

    const enriched = (products || []).map((p) => ({
      ...p,
      variants: (variants || [])
        .filter((v) => v.product_id === p.id)
        .map(normalizeVariant),
    }));

    return { products: enriched, isPreviewMode: false };
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      const fallbackProducts = structuredClone(INITIAL_PRODUCTS)
        .filter((p) => p.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(normalizeProduct);
      return {
        products: fallbackProducts,
        isPreviewMode: true,
        supabaseOffline: true,
      };
    }
    throw err;
  }
}

export async function getAdminCatalogData() {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const products = [...db.products]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(normalizeProduct);
    return { products, isPreviewMode: true };
  }

  const admin = createSupabaseAdminClient();
  const { data: products, error: prodError } = await admin
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true });

  if (prodError) throw new Error(prodError.message);

  const { data: variants, error: varError } = await admin
    .from("product_variants")
    .select("*")
    .order("weight_grams", { ascending: true });

  if (varError) throw new Error(varError.message);

  const enriched = (products || []).map((p) => ({
    ...p,
    variants: (variants || [])
      .filter((v) => v.product_id === p.id)
      .map(normalizeVariant),
  }));

  return { products: enriched, isPreviewMode: false };
}

function withDefaultSettings(raw) {
  const base = raw || structuredClone(INITIAL_SITE_SETTINGS);
  const rawBank = String(base.bank_info || "").trim();
  const isLegacyBankDefault =
    !rawBank || rawBank === "Transfer Bank & QRIS Resmi CimoFood";

  return {
    ...INITIAL_SITE_SETTINGS,
    ...base,
    bank_info: isLegacyBankDefault ? INITIAL_SITE_SETTINGS.bank_info : rawBank,
    qris_image_url: base.qris_image_url || DEFAULT_QRIS_IMAGE_URL,
  };
}

export async function getSiteSettings() {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    return { settings: withDefaultSettings(db.settings), isPreviewMode: true };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return {
      settings: withDefaultSettings(data),
      isPreviewMode: false,
    };
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      return {
        settings: withDefaultSettings(null),
        isPreviewMode: true,
        supabaseOffline: true,
      };
    }
    throw err;
  }
}

export async function createOrder(input, options = {}) {
  const userId = options?.userId || null;
  const saveDefaultAddress = Boolean(input.saveDefaultAddress);
  const customerName = String(input.customerName || "").trim();
  const customerWhatsapp = normalizeWhatsapp(input.customerWhatsapp);
  const rawShippingAddress = String(input.shippingAddress || "").trim();
  const courier = String(input.courier || "").trim();
  const requestedPaymentMethod = String(input.paymentMethod || "qris")
    .trim()
    .toLowerCase();
  const notes = String(input.notes || "").trim();
  const referralCode = String(input.referralCode || "").trim() || null;
  const itemsInput = Array.isArray(input.items) ? input.items : [];

  if (!customerName || customerName.length < 2) {
    throw new Error("Nama penerima wajib diisi minimal 2 karakter.");
  }
  if (!customerWhatsapp || customerWhatsapp.length < 9) {
    throw new Error("Nomor HP / WhatsApp tidak valid.");
  }
  if (!rawShippingAddress || rawShippingAddress.length < 5) {
    throw new Error("Alamat pengiriman atau titik COD wajib diisi minimal 5 karakter.");
  }
  if (!COURIERS.some((c) => c.id === courier)) {
    throw new Error("Pilih metode pengantaran yang tersedia.");
  }
  if (itemsInput.length === 0) {
    throw new Error("Belum ada produk yang dipilih.");
  }

  // Luar Kota via Shopee selalu wajib QRIS di awal; COD Purwokerto bebas pilih COD Tunai atau QRIS.
  const paymentMethod =
    courier === "COD Area Dekat" && requestedPaymentMethod === "cod_tunai"
      ? "cod_tunai"
      : "qris";
  const initialStatus =
    paymentMethod === "cod_tunai" ? "dikemas" : "menunggu_pembayaran";

  const shippingAddress = rawShippingAddress;

  const { products } = await getCatalogData();
  const { settings } = await getSiteSettings();
  const packingFee = Number(settings.packing_fee ?? 2000);

  const variantMap = new Map();
  for (const prod of products) {
    for (const v of prod.variants || []) {
      variantMap.set(v.id, { ...normalizeVariant(v), product_name: prod.name });
    }
  }

  // Merge duplicate variantIds so per-variant stock validation is exact.
  const mergedQtyMap = new Map();
  for (const entry of itemsInput) {
    const qty = Number(entry.quantity || 0);
    if (!Number.isInteger(qty) || qty <= 0 || qty > 100) {
      throw new Error("Jumlah item tidak valid.");
    }
    const prevQty = mergedQtyMap.get(entry.variantId) || 0;
    mergedQtyMap.set(entry.variantId, prevQty + qty);
  }

  let subtotalSell = 0;
  let subtotalBase = 0;
  const orderItems = [];
  const stockDeductions = [];

  for (const [variantId, qty] of mergedQtyMap.entries()) {
    const variant = variantMap.get(variantId);
    if (!variant) {
      throw new Error("Salah satu varian produk tidak ditemukan.");
    }
    if (variant.stock_qty <= 0 || !variant.is_available) {
      throw new Error(
        `${variant.product_name} (${variant.size_label}) sedang habis.`
      );
    }
    if (qty > variant.stock_qty) {
      throw new Error(
        `Stok ${variant.product_name} (${variant.size_label}) hanya tersisa ${variant.stock_qty}.`
      );
    }

    subtotalSell += variant.sell_price * qty;
    subtotalBase += variant.base_price * qty;
    orderItems.push({
      variant_id: variant.id,
      product_name: variant.product_name,
      size_label: variant.size_label,
      quantity: qty,
      unit_base_price: variant.base_price,
      unit_sell_price: variant.sell_price,
    });
    stockDeductions.push({
      variantId: variant.id,
      delta: -qty,
      label: `${variant.product_name} (${variant.size_label})`,
    });
  }

  const orderCode = generateOrderCode();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const paymentExpiresAt =
    paymentMethod === "qris"
      ? new Date(nowMs + PAYMENT_DEADLINE_MS).toISOString()
      : null;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    adjustLocalStock(db.products, stockDeductions);
    const newOrder = {
      id: `ord-${nowMs}`,
      order_code: orderCode,
      customer_name: customerName,
      customer_whatsapp: customerWhatsapp,
      shipping_address: shippingAddress,
      courier,
      subtotal_sell: subtotalSell,
      subtotal_base: subtotalBase,
      packing_fee: packingFee,
      shipping_cost: 0,
      total_amount: subtotalSell + packingFee,
      status: initialStatus,
      payment_proof_url: null,
      payment_provider: null,
      payment_order_id: null,
      payment_snap_token: null,
      payment_redirect_url: null,
      payment_method: paymentMethod,
      payment_reference: null,
      payment_fee: 0,
      paid_at: null,
      payment_expires_at: paymentExpiresAt,
      cancel_reason: null,
      tracking_number: null,
      packing_proof_url: null,
      referral_code: referralCode,
      notes: notes || null,
      user_id: userId,
      created_at: nowIso,
      updated_at: nowIso,
      items: orderItems,
    };
    db.orders.unshift(newOrder);
    await writeLocalDb(db);
    return { order: newOrder, settings };
  }

  const admin = createSupabaseAdminClient();
  const rollbackStock = await adjustSupabaseStock(admin, stockDeductions);

  const { data: orderRow, error: orderErr } = await admin
    .from("orders")
    .insert({
      order_code: orderCode,
      customer_name: customerName,
      customer_whatsapp: customerWhatsapp,
      shipping_address: shippingAddress,
      courier,
      subtotal_sell: subtotalSell,
      subtotal_base: subtotalBase,
      packing_fee: packingFee,
      shipping_cost: 0,
      total_amount: subtotalSell + packingFee,
      status: initialStatus,
      payment_method: paymentMethod,
      payment_expires_at: paymentExpiresAt,
      cancel_reason: null,
      referral_code: referralCode,
      notes: notes || null,
      user_id: userId,
    })
    .select("*")
    .single();

  if (orderErr) {
    await rollbackStock();
    throw new Error(orderErr.message);
  }

  const itemsWithOrderId = orderItems.map((it) => ({
    ...it,
    order_id: orderRow.id,
  }));
  const { error: itemsErr } = await admin
    .from("order_items")
    .insert(itemsWithOrderId);

  if (itemsErr) {
    await admin.from("orders").delete().eq("id", orderRow.id);
    await rollbackStock();
    throw new Error(itemsErr.message);
  }

  if (userId) {
    try {
      const { data: existingProfile } = await admin
        .from("profiles")
        .select("id, full_name, whatsapp, default_address")
        .eq("id", userId)
        .maybeSingle();

      const shouldUpdateAddress =
        saveDefaultAddress || !String(existingProfile?.default_address || "").trim();
      const nextFullName =
        String(existingProfile?.full_name || "").trim() || customerName;
      const nextWhatsapp =
        String(existingProfile?.whatsapp || "").trim() || customerWhatsapp;
      const nextAddress = shouldUpdateAddress
        ? shippingAddress
        : existingProfile?.default_address || "";

      await admin.from("profiles").upsert({
        id: userId,
        full_name: nextFullName,
        whatsapp: nextWhatsapp,
        default_address: nextAddress,
      });
    } catch {
      // Abaikan sinkronisasi profil agar pesanan tetap berhasil dibuat
    }
  }

  return { order: { ...orderRow, items: orderItems }, settings };
}

export async function trackOrder(orderCode, whatsapp, options = {}) {
  const userId = options?.userId || null;
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const cleanWa = normalizeWhatsapp(whatsapp);
  if (!cleanCode || (!cleanWa && !userId)) {
    throw new Error("Masukkan kode pesanan dan nomor WhatsApp.");
  }

  const { settings } = await getSiteSettings();

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    if (expireOverdueLocalOrders(db)) {
      await writeLocalDb(db);
    }
    const found = db.orders.find((o) => {
      if (o.order_code.toUpperCase() !== cleanCode) return false;
      if (userId && o.user_id && o.user_id === userId) return true;
      return Boolean(cleanWa && normalizeWhatsapp(o.customer_whatsapp) === cleanWa);
    });
    if (!found) {
      throw new Error(
        "Pesanan tidak ditemukan. Periksa kembali kode pesanan dan nomor WhatsApp."
      );
    }
    return { order: await enrichOrderWithMedia(null, found), settings };
  }

  const admin = createSupabaseAdminClient();
  const { data: candidate, error } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (error) throw new Error(error.message);
  const ownsOrder = Boolean(userId && candidate?.user_id === userId);
  const waMatches = Boolean(
    cleanWa &&
      candidate &&
      normalizeWhatsapp(candidate.customer_whatsapp) === cleanWa
  );
  const order = candidate && (ownsOrder || waMatches) ? candidate : null;

  if (!order) {
    throw new Error(
      "Pesanan tidak ditemukan. Periksa kembali kode pesanan dan nomor WhatsApp."
    );
  }

  if (isOrderPaymentExpired(order)) {
    const expired = await expireOverdueSupabaseOrders(admin, order.id);
    if (expired > 0) {
      const { data: refreshed } = await admin
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", order.id)
        .single();
      if (refreshed) {
        return { order: await enrichOrderWithMedia(admin, refreshed), settings };
      }
    }
  }

  return { order: await enrichOrderWithMedia(admin, order), settings };
}

export async function attachPaymentProof({
  orderCode,
  whatsapp,
  userId = null,
  fileBuffer,
  mimeType,
}) {
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const cleanWa = normalizeWhatsapp(whatsapp);
  const { ext, toDataUrl } = validateImageUpload({ fileBuffer, mimeType });

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    if (expireOverdueLocalOrders(db)) {
      await writeLocalDb(db);
    }
    const idx = db.orders.findIndex((o) => {
      if (o.order_code.toUpperCase() !== cleanCode) return false;
      if (o.user_id) return Boolean(userId && o.user_id === userId);
      return Boolean(cleanWa && normalizeWhatsapp(o.customer_whatsapp) === cleanWa);
    });
    if (idx === -1) {
      throw new Error("Pesanan tidak ditemukan atau bukan milik akun ini.");
    }
    const current = db.orders[idx];
    if (current.status === "dibatalkan") {
      throw new Error(
        current.cancel_reason ||
          "Pesanan ini sudah dibatalkan. Silakan buat pesanan baru di katalog."
      );
    }
    if (current.status === "selesai") {
      throw new Error("Pesanan ini sudah selesai.");
    }
    db.orders[idx].payment_proof_url = toDataUrl();
    db.orders[idx].payment_expires_at = null;
    if (isUnpaidOrderStatus(db.orders[idx].status)) {
      db.orders[idx].status = "verifikasi_bayar";
    }
    db.orders[idx].updated_at = new Date().toISOString();
    await writeLocalDb(db);
    return { order: await enrichOrderWithMedia(null, db.orders[idx]) };
  }

  const admin = createSupabaseAdminClient();
  const { data: candidate, error: findErr } = await admin
    .from("orders")
    .select("*")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!candidate) {
    throw new Error("Pesanan tidak ditemukan untuk kode ini.");
  }
  if (candidate.user_id) {
    if (!userId || candidate.user_id !== userId) {
      throw new Error(
        "Silakan masuk dengan akun pemilik pesanan ini untuk mengunggah bukti pembayaran."
      );
    }
  } else if (!cleanWa || normalizeWhatsapp(candidate.customer_whatsapp) !== cleanWa) {
    throw new Error("Pesanan tidak ditemukan untuk kode & nomor WhatsApp ini.");
  }
  const existing = candidate;

  if (isOrderPaymentExpired(existing)) {
    await expireOverdueSupabaseOrders(admin, existing.id);
    throw new Error(
      "Batas waktu pembayaran 24 jam sudah berakhir. Pesanan otomatis dibatalkan dan stok telah dikembalikan."
    );
  }

  if (existing.status === "dibatalkan") {
    throw new Error(
      existing.cancel_reason ||
        "Pesanan ini sudah dibatalkan. Silakan buat pesanan baru di katalog."
    );
  }
  if (existing.status === "selesai") {
    throw new Error("Pesanan ini sudah selesai.");
  }

  const storagePath = `${existing.order_code}-${Date.now()}.${ext}`;
  await uploadImageToBucket(admin, {
    bucket: "payment-proofs",
    objectPath: storagePath,
    fileBuffer,
    mimeType,
  });

  const nextStatus = isUnpaidOrderStatus(existing.status)
    ? "verifikasi_bayar"
    : existing.status;

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      payment_proof_url: storagePath,
      payment_expires_at: null,
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);
  await removeStorageObjectQuietly(
    admin,
    "payment-proofs",
    existing.payment_proof_url
  );
  return { order: await enrichOrderWithMedia(admin, updated) };
}

/**
 * Cancels an unpaid order on behalf of the buyer and immediately restores variant stock.
 */
export async function cancelOrderByBuyer({
  orderCode,
  whatsapp,
  userId = null,
}) {
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const cleanWa = normalizeWhatsapp(whatsapp);
  if (!cleanCode || (!cleanWa && !userId)) {
    throw new Error("Kode pesanan wajib disertakan.");
  }

  const buyerCancelReason = "Dibatalkan oleh pembeli sebelum pembayaran.";
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    if (expireOverdueLocalOrders(db)) {
      await writeLocalDb(db);
    }
    const idx = db.orders.findIndex((o) => {
      if (o.order_code.toUpperCase() !== cleanCode) return false;
      if (o.user_id) return Boolean(userId && o.user_id === userId);
      return Boolean(cleanWa && normalizeWhatsapp(o.customer_whatsapp) === cleanWa);
    });
    if (idx === -1) {
      throw new Error("Pesanan tidak ditemukan atau bukan milik akun ini.");
    }
    const existing = db.orders[idx];
    if (existing.status === "dibatalkan") {
      return { order: await enrichOrderWithMedia(null, existing) };
    }
    if (!isUnpaidOrderStatus(existing.status)) {
      throw new Error(
        "Pesanan yang sudah dibayar atau sedang diproses tidak dapat dibatalkan sendiri."
      );
    }
    adjustLocalStock(
      db.products,
      (existing.items || []).map((it) => ({
        variantId: it.variant_id,
        delta: Number(it.quantity || 0),
        label: `${it.product_name} (${it.size_label})`,
      }))
    );
    db.orders[idx] = {
      ...existing,
      status: "dibatalkan",
      cancel_reason: buyerCancelReason,
      payment_expires_at: null,
      updated_at: nowIso,
    };
    await writeLocalDb(db);
    return { order: await enrichOrderWithMedia(null, db.orders[idx]) };
  }

  const admin = createSupabaseAdminClient();
  const { data: candidate, error: findErr } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!candidate) {
    throw new Error("Pesanan tidak ditemukan.");
  }
  if (candidate.user_id) {
    if (!userId || candidate.user_id !== userId) {
      throw new Error(
        "Silakan masuk dengan akun pemilik pesanan ini untuk membatalkan pesanan."
      );
    }
  } else if (!cleanWa || normalizeWhatsapp(candidate.customer_whatsapp) !== cleanWa) {
    throw new Error("Pesanan tidak ditemukan untuk kode & nomor WhatsApp ini.");
  }
  const existing = candidate;

  if (existing.status === "dibatalkan") {
    return { order: await enrichOrderWithMedia(admin, existing) };
  }
  if (!isUnpaidOrderStatus(existing.status)) {
    throw new Error(
      "Pesanan yang sudah dibayar atau sedang diproses tidak dapat dibatalkan sendiri."
    );
  }

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      status: "dibatalkan",
      cancel_reason: buyerCancelReason,
      payment_expires_at: null,
      updated_at: nowIso,
    })
    .eq("id", existing.id)
    .eq("status", existing.status)
    .select("*, order_items(*)")
    .maybeSingle();

  if (updateErr) throw new Error(updateErr.message);
  if (!updated) {
    throw new Error("Status pesanan baru saja berubah. Muat ulang halaman.");
  }

  try {
    await adjustSupabaseStock(
      admin,
      (existing.order_items || []).map((it) => ({
        variantId: it.variant_id,
        delta: Number(it.quantity || 0),
        label: `${it.product_name} (${it.size_label})`,
      }))
    );
  } catch {
    // Abaikan jika varian produk sudah dihapus admin
  }

  return { order: await enrichOrderWithMedia(admin, updated) };
}

/**
 * Marks a shipped order as received/completed by the buyer verified by account ownership or order code + WhatsApp.
 */
export async function confirmOrderReceipt({
  orderCode,
  whatsapp,
  userId = null,
}) {
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const cleanWa = normalizeWhatsapp(whatsapp);
  if (!cleanCode || (!cleanWa && !userId)) {
    throw new Error("Kode pesanan wajib disertakan.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => {
      if (o.order_code.toUpperCase() !== cleanCode) return false;
      if (o.user_id) return Boolean(userId && o.user_id === userId);
      return Boolean(cleanWa && normalizeWhatsapp(o.customer_whatsapp) === cleanWa);
    });
    if (idx === -1) {
      throw new Error("Pesanan tidak ditemukan atau bukan milik akun ini.");
    }
    const existing = db.orders[idx];
    if (existing.status === "selesai") {
      return { order: await enrichOrderWithMedia(null, existing) };
    }
    if (existing.status !== "dikirim") {
      throw new Error(
        "Konfirmasi penerimaan tersedia setelah admin mengunggah foto packing dan menandai pesanan Dikirim."
      );
    }
    db.orders[idx].status = "selesai";
    db.orders[idx].updated_at = new Date().toISOString();
    await writeLocalDb(db);
    return { order: await enrichOrderWithMedia(null, db.orders[idx]) };
  }

  const admin = createSupabaseAdminClient();
  const { data: candidate, error: findErr } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("order_code", cleanCode)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!candidate) {
    throw new Error("Pesanan tidak ditemukan.");
  }
  if (candidate.user_id) {
    if (!userId || candidate.user_id !== userId) {
      throw new Error(
        "Silakan masuk dengan akun pemilik pesanan ini untuk mengonfirmasi penerimaan."
      );
    }
  } else if (!cleanWa || normalizeWhatsapp(candidate.customer_whatsapp) !== cleanWa) {
    throw new Error("Pesanan tidak ditemukan untuk kode & nomor WhatsApp ini.");
  }
  const existing = candidate;

  if (existing.status === "selesai") {
    return { order: await enrichOrderWithMedia(admin, existing) };
  }
  if (existing.status !== "dikirim") {
    throw new Error(
      "Konfirmasi penerimaan tersedia setelah admin mengunggah foto packing dan menandai pesanan Dikirim."
    );
  }

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      status: "selesai",
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);
  return { order: await enrichOrderWithMedia(admin, updated) };
}

export async function getAuthenticatedAdmin() {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const isPreviewAdmin = cookieStore.get(PREVIEW_COOKIE)?.value === "1";
    return isPreviewAdmin
      ? { email: "preview-admin@cimofood.local", isPreviewMode: true }
      : null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user || !isAuthorizedAdminUser(data.user)) return null;
    return { email: data.user.email, id: data.user.id, isPreviewMode: false };
  } catch {
    return null;
  }
}

export async function signInAdmin({ email, password }) {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.set(PREVIEW_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return { email: "preview-admin@cimofood.local", isPreviewMode: true };
  }

  let supabase;
  let data;
  let error;
  try {
    supabase = await createSupabaseServerClient();
    const res = await supabase.auth.signInWithPassword({
      email: String(email || "").trim().toLowerCase(),
      password: String(password || ""),
    });
    data = res.data;
    error = res.error;
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      throw new Error(
        "Database Supabase sedang tidak terjangkau (jika pakai Free Tier dan tidak aktif >7 hari, klik Restore Project di dashboard Supabase)."
      );
    }
    throw err;
  }

  if (error) {
    if (isSupabaseNetworkError(error)) {
      throw new Error(
        "Database Supabase sedang tidak terjangkau (jika pakai Free Tier dan tidak aktif >7 hari, klik Restore Project di dashboard Supabase)."
      );
    }
    const code = String(error.code || "").toLowerCase();
    const msg = String(error.message || "").toLowerCase();
    if (
      code === "invalid_credentials" ||
      msg.includes("invalid login credentials")
    ) {
      throw new Error("Email atau kata sandi admin salah.");
    }
    if (
      code === "email_not_confirmed" ||
      msg.includes("email not confirmed")
    ) {
      throw new Error(
        "Email admin belum terkonfirmasi di Supabase Auth. Buka Authentication -> Users di Supabase lalu konfirmasi user Anda."
      );
    }
    if (msg.includes("invalid path") || error.status === 404) {
      throw new Error(
        "URL Supabase di .env.local tidak valid (pastikan tanpa akhiran /rest/v1) atau server dev perlu direstart."
      );
    }
    throw new Error(`Gagal login Supabase Auth: ${error.message}`);
  }
  if (!isAuthorizedAdminUser(data.user)) {
    await supabase.auth.signOut();
    throw new Error(
      "Akun ini belum diizinkan mengakses admin (periksa ADMIN_EMAILS)."
    );
  }
  if (data.user?.app_metadata?.role !== "admin") {
    try {
      const admin = createSupabaseAdminClient();
      await admin.auth.admin.updateUserById(data.user.id, {
        app_metadata: { ...(data.user.app_metadata || {}), role: "admin" },
      });
    } catch {
      // Tetap izinkan login via whitelist ADMIN_EMAILS jika sync metadata gagal
    }
  }
  return { email: data.user.email, id: data.user.id, isPreviewMode: false };
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.delete(PREVIEW_COOKIE);
    return;
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}

function normalizeCustomerEmail(raw) {
  return String(raw || "").trim().toLowerCase();
}

function isValidCustomerEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function formatCustomerSession(user, profile) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email || "",
    isAdmin: isAuthorizedAdminUser(user),
    fullName:
      String(profile?.full_name || user.user_metadata?.full_name || "").trim(),
    whatsapp:
      String(profile?.whatsapp || user.user_metadata?.whatsapp || "").trim(),
    defaultAddress: String(profile?.default_address || "").trim(),
    createdAt: user.created_at || null,
  };
}

export async function getAuthenticatedUser() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) return null;

    const admin = createSupabaseAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("id, full_name, whatsapp, default_address")
      .eq("id", data.user.id)
      .maybeSingle();

    return formatCustomerSession(data.user, profile);
  } catch {
    return null;
  }
}

export async function registerCustomer({
  fullName,
  email,
  whatsapp,
  password,
  defaultAddress = "",
}) {
  const cleanName = String(fullName || "").trim();
  const cleanEmail = normalizeCustomerEmail(email);
  const cleanWa = normalizeWhatsapp(whatsapp);
  const cleanPassword = String(password || "");
  const cleanAddress = String(defaultAddress || "").trim();

  if (cleanName.length < 2) {
    throw new Error("Nama lengkap wajib diisi minimal 2 karakter.");
  }
  if (!isValidCustomerEmail(cleanEmail)) {
    throw new Error("Format alamat email tidak valid.");
  }
  if (!cleanWa || cleanWa.length < 9) {
    throw new Error("Nomor HP / WhatsApp tidak valid (minimal 9 digit).");
  }
  if (cleanPassword.length < 6) {
    throw new Error("Kata sandi minimal 6 karakter.");
  }
  if (!isSupabaseConfigured()) {
    throw new Error("Layanan akun belum tersambung ke Supabase.");
  }

  const admin = createSupabaseAdminClient();
  let created;
  let createErr;
  try {
    const res = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: {
        full_name: cleanName,
        whatsapp: cleanWa,
      },
    });
    created = res.data;
    createErr = res.error;
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      throw new Error(
        "Database Supabase sedang tidak terjangkau. Coba beberapa saat lagi."
      );
    }
    throw err;
  }

  if (createErr || !created?.user) {
    const msg = String(createErr?.message || "").toLowerCase();
    if (
      msg.includes("already been registered") ||
      msg.includes("already exists") ||
      msg.includes("duplicate")
    ) {
      throw new Error("Email ini sudah terdaftar. Silakan langsung masuk.");
    }
    throw new Error(createErr?.message || "Gagal mendaftarkan akun.");
  }

  const profilePayload = {
    id: created.user.id,
    full_name: cleanName,
    whatsapp: cleanWa,
    default_address: cleanAddress,
  };
  await admin.from("profiles").upsert(profilePayload);

  const supabase = await createSupabaseServerClient();
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });
  if (signInErr) {
    throw new Error(
      "Akun berhasil dibuat, namun sesi otomatis gagal dimulai. Silakan masuk manual."
    );
  }

  return {
    user: formatCustomerSession(created.user, profilePayload),
  };
}

export async function signInCustomer({ email, password }) {
  const cleanEmail = normalizeCustomerEmail(email);
  const cleanPassword = String(password || "");
  if (!isValidCustomerEmail(cleanEmail)) {
    throw new Error("Masukkan alamat email yang valid.");
  }
  if (!cleanPassword) {
    throw new Error("Masukkan kata sandi akunmu.");
  }
  if (!isSupabaseConfigured()) {
    throw new Error("Layanan akun belum tersambung ke Supabase.");
  }

  const supabase = await createSupabaseServerClient();
  let data;
  let error;
  try {
    const res = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPassword,
    });
    data = res.data;
    error = res.error;
  } catch (err) {
    if (isSupabaseNetworkError(err)) {
      throw new Error(
        "Database Supabase sedang tidak terjangkau. Coba beberapa saat lagi."
      );
    }
    throw err;
  }

  if (error || !data?.user) {
    const code = String(error?.code || "").toLowerCase();
    const msg = String(error?.message || "").toLowerCase();
    if (
      code === "invalid_credentials" ||
      msg.includes("invalid login credentials")
    ) {
      throw new Error("Email atau kata sandi salah.");
    }
    if (
      code === "email_not_confirmed" ||
      msg.includes("email not confirmed")
    ) {
      throw new Error("Email akun belum terkonfirmasi.");
    }
    throw new Error(error?.message || "Gagal masuk ke akun.");
  }

  const admin = createSupabaseAdminClient();
  if (
    isAuthorizedAdminUser(data.user) &&
    data.user?.app_metadata?.role !== "admin"
  ) {
    try {
      await admin.auth.admin.updateUserById(data.user.id, {
        app_metadata: { ...(data.user.app_metadata || {}), role: "admin" },
      });
    } catch {
      // Abaikan jika sinkronisasi metadata admin gagal sementara
    }
  }

  let { data: profile } = await admin
    .from("profiles")
    .select("id, full_name, whatsapp, default_address")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    const fallbackName =
      String(data.user.user_metadata?.full_name || "").trim() ||
      cleanEmail.split("@")[0];
    const fallbackWa = String(data.user.user_metadata?.whatsapp || "").trim();
    const { data: createdProfile } = await admin
      .from("profiles")
      .upsert({
        id: data.user.id,
        full_name: fallbackName,
        whatsapp: fallbackWa,
        default_address: "",
      })
      .select("id, full_name, whatsapp, default_address")
      .maybeSingle();
    profile = createdProfile;
  }

  return {
    user: formatCustomerSession(data.user, profile),
  };
}

export async function signOutCustomer() {
  if (!isSupabaseConfigured()) return;
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}

export async function updateCustomerProfile(
  userId,
  { fullName, whatsapp, defaultAddress = "" }
) {
  if (!userId) {
    throw new Error("Sesi akun tidak ditemukan. Silakan masuk ulang.");
  }
  const cleanName = String(fullName || "").trim();
  const cleanWa = normalizeWhatsapp(whatsapp);
  const cleanAddress = String(defaultAddress || "").trim();

  if (cleanName.length < 2) {
    throw new Error("Nama lengkap wajib diisi minimal 2 karakter.");
  }
  if (!cleanWa || cleanWa.length < 9) {
    throw new Error("Nomor HP / WhatsApp tidak valid (minimal 9 digit).");
  }

  const admin = createSupabaseAdminClient();
  const { error: upsertErr } = await admin.from("profiles").upsert({
    id: userId,
    full_name: cleanName,
    whatsapp: cleanWa,
    default_address: cleanAddress,
  });
  if (upsertErr) throw new Error(upsertErr.message);

  try {
    await admin.auth.admin.updateUserById(userId, {
      user_metadata: {
        full_name: cleanName,
        whatsapp: cleanWa,
      },
    });
  } catch {
    // Profil utama di tabel profiles sudah tersimpan
  }

  const refreshed = await getAuthenticatedUser();
  return { user: refreshed };
}

export async function changeCustomerPassword({
  currentPassword,
  newPassword,
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Silakan masuk terlebih dahulu.");
  }
  const oldPass = String(currentPassword || "");
  const nextPass = String(newPassword || "");
  if (!oldPass) {
    throw new Error("Masukkan kata sandi saat ini.");
  }
  if (nextPass.length < 6) {
    throw new Error("Kata sandi baru minimal 6 karakter.");
  }
  if (oldPass === nextPass) {
    throw new Error("Kata sandi baru harus berbeda dari kata sandi saat ini.");
  }

  const supabase = await createSupabaseServerClient();
  const { error: verifyErr } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: oldPass,
  });
  if (verifyErr) {
    throw new Error("Kata sandi saat ini tidak sesuai.");
  }

  const { error: updateErr } = await supabase.auth.updateUser({
    password: nextPass,
  });
  if (updateErr) {
    throw new Error(updateErr.message || "Gagal memperbarui kata sandi.");
  }

  return { ok: true };
}

export async function listUserOrders(userId) {
  const { settings } = await getSiteSettings();
  if (!userId || !isSupabaseConfigured()) {
    return { orders: [], settings };
  }

  const admin = createSupabaseAdminClient();
  await expireOverdueSupabaseOrders(admin);

  const { data, error } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const orders = await Promise.all(
    (data || []).map((row) => enrichOrderWithMedia(admin, row))
  );

  return { orders, settings };
}

export async function listAdminOrders() {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    if (expireOverdueLocalOrders(db)) {
      await writeLocalDb(db);
    }
    return Promise.all(
      db.orders.map((order) => enrichOrderWithMedia(null, order))
    );
  }

  const admin = createSupabaseAdminClient();
  await expireOverdueSupabaseOrders(admin);

  const { data, error } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const userEmailMap = new Map();
  const hasLinkedUsers = (data || []).some((row) => Boolean(row.user_id));
  if (hasLinkedUsers) {
    try {
      const { data: usersPage } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 200,
      });
      for (const u of usersPage?.users || []) {
        if (u.id && u.email) {
          userEmailMap.set(u.id, u.email);
        }
      }
    } catch {
      // Abaikan jika gagal memuat daftar email akun
    }
  }

  return Promise.all(
    (data || []).map(async (row) => {
      const enriched = await enrichOrderWithMedia(admin, row);
      return {
        ...enriched,
        customer_account_email: row.user_id
          ? userEmailMap.get(row.user_id) || null
          : null,
      };
    })
  );
}

export async function updateAdminOrder(orderId, payload) {
  const nextShipping =
    payload.shipping_cost !== undefined
      ? Math.max(0, Math.round(Number(payload.shipping_cost || 0)))
      : undefined;
  const nextStatus = payload.status;
  const nextTracking =
    payload.tracking_number !== undefined
      ? String(payload.tracking_number || "").trim() || null
      : undefined;
  const nextAddress =
    payload.shipping_address !== undefined
      ? String(payload.shipping_address || "").trim()
      : undefined;
  const nextNotes =
    payload.notes !== undefined
      ? String(payload.notes || "").trim() || null
      : undefined;
  const nextCancelReason =
    payload.cancel_reason !== undefined
      ? String(payload.cancel_reason || "").trim() || null
      : undefined;

  if (nextStatus && !ORDER_STATUS_META[nextStatus]) {
    throw new Error("Status pesanan tidak valid.");
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error("Pesanan tidak ditemukan.");

    const current = db.orders[idx];
    const resolvedStatus = nextStatus || current.status;
    if (resolvedStatus === "dikirim" && !current.packing_proof_url) {
      throw new Error(
        "Unggah Foto Bukti Packing 4 Lapis terlebih dahulu sebelum mengubah status menjadi Dikirim."
      );
    }

    const prevCanceled = current.status === "dibatalkan";
    const willCancel = resolvedStatus === "dibatalkan";

    if (!prevCanceled && willCancel) {
      adjustLocalStock(
        db.products,
        (current.items || []).map((it) => ({
          variantId: it.variant_id,
          delta: Number(it.quantity || 0),
          label: `${it.product_name} (${it.size_label})`,
        }))
      );
    } else if (prevCanceled && !willCancel) {
      adjustLocalStock(
        db.products,
        (current.items || []).map((it) => ({
          variantId: it.variant_id,
          delta: -Number(it.quantity || 0),
          label: `${it.product_name} (${it.size_label})`,
        }))
      );
    }

    const shippingCost =
      nextShipping !== undefined ? nextShipping : current.shipping_cost;
    const totalAmount =
      Number(current.subtotal_sell) +
      Number(current.packing_fee) +
      Number(shippingCost);
    const shippingChanged =
      Number(shippingCost) !== Number(current.shipping_cost);

    let nextExpiresAt = current.payment_expires_at ?? null;
    let nextPaidAt = current.paid_at ?? null;
    let resolvedCancelReason = current.cancel_reason ?? null;

    if (resolvedStatus === "dikemas" || resolvedStatus === "dibayar") {
      nextExpiresAt = null;
      if (current.payment_method !== "cod_tunai" && !nextPaidAt) {
        nextPaidAt = nowIso;
      }
      resolvedCancelReason = null;
    } else if (
      resolvedStatus === "menunggu_pembayaran" &&
      current.status !== "menunggu_pembayaran"
    ) {
      nextExpiresAt = new Date(nowMs + PAYMENT_DEADLINE_MS).toISOString();
      resolvedCancelReason = null;
    } else if (resolvedStatus === "dibatalkan") {
      nextExpiresAt = null;
      resolvedCancelReason =
        nextCancelReason || current.cancel_reason || "Dibatalkan oleh admin.";
    } else if (resolvedStatus === "dikirim" || resolvedStatus === "selesai") {
      nextExpiresAt = null;
      resolvedCancelReason = null;
    }

    db.orders[idx] = {
      ...current,
      shipping_cost: shippingCost,
      total_amount: totalAmount,
      status: resolvedStatus,
      paid_at: nextPaidAt,
      payment_expires_at: nextExpiresAt,
      cancel_reason: resolvedCancelReason,
      tracking_number:
        nextTracking !== undefined ? nextTracking : current.tracking_number,
      shipping_address:
        nextAddress !== undefined && nextAddress
          ? nextAddress
          : current.shipping_address,
      notes: nextNotes !== undefined ? nextNotes : current.notes,
      ...(shippingChanged && !current.paid_at
        ? {
            payment_order_id: null,
            payment_snap_token: null,
            payment_redirect_url: null,
          }
        : {}),
      updated_at: nowIso,
    };
    await writeLocalDb(db);
    return enrichOrderWithMedia(null, db.orders[idx]);
  }

  const admin = createSupabaseAdminClient();
  const { data: current, error: findErr } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", orderId)
    .single();

  if (findErr || !current) throw new Error("Pesanan tidak ditemukan.");

  const resolvedStatus = nextStatus || current.status;
  if (resolvedStatus === "dikirim" && !current.packing_proof_url) {
    throw new Error(
      "Unggah Foto Bukti Packing 4 Lapis terlebih dahulu sebelum mengubah status menjadi Dikirim."
    );
  }

  const prevCanceled = current.status === "dibatalkan";
  const willCancel = resolvedStatus === "dibatalkan";

  let rollbackStock = null;
  if (!prevCanceled && willCancel) {
    rollbackStock = await adjustSupabaseStock(
      admin,
      (current.order_items || []).map((it) => ({
        variantId: it.variant_id,
        delta: Number(it.quantity || 0),
        label: `${it.product_name} (${it.size_label})`,
      }))
    );
  } else if (prevCanceled && !willCancel) {
    rollbackStock = await adjustSupabaseStock(
      admin,
      (current.order_items || []).map((it) => ({
        variantId: it.variant_id,
        delta: -Number(it.quantity || 0),
        label: `${it.product_name} (${it.size_label})`,
      }))
    );
  }

  const shippingCost =
    nextShipping !== undefined ? nextShipping : current.shipping_cost;
  const totalAmount =
    Number(current.subtotal_sell) +
    Number(current.packing_fee) +
    Number(shippingCost);
  const shippingChanged =
    Number(shippingCost) !== Number(current.shipping_cost);

  const updateFields = {
    shipping_cost: shippingCost,
    total_amount: totalAmount,
    status: resolvedStatus,
    tracking_number:
      nextTracking !== undefined ? nextTracking : current.tracking_number,
    ...(nextAddress !== undefined && nextAddress
      ? { shipping_address: nextAddress }
      : {}),
    ...(nextNotes !== undefined ? { notes: nextNotes } : {}),
    updated_at: nowIso,
  };

  if (resolvedStatus === "dikemas" || resolvedStatus === "dibayar") {
    updateFields.payment_expires_at = null;
    updateFields.cancel_reason = null;
    if (current.payment_method !== "cod_tunai" && !current.paid_at) {
      updateFields.paid_at = nowIso;
    }
  } else if (
    resolvedStatus === "menunggu_pembayaran" &&
    current.status !== "menunggu_pembayaran"
  ) {
    updateFields.payment_expires_at = new Date(
      nowMs + PAYMENT_DEADLINE_MS
    ).toISOString();
    updateFields.cancel_reason = null;
  } else if (resolvedStatus === "dibatalkan") {
    updateFields.payment_expires_at = null;
    updateFields.cancel_reason =
      nextCancelReason || current.cancel_reason || "Dibatalkan oleh admin.";
  } else if (resolvedStatus === "dikirim" || resolvedStatus === "selesai") {
    updateFields.payment_expires_at = null;
    updateFields.cancel_reason = null;
  }

  if (shippingChanged && !current.paid_at) {
    updateFields.payment_order_id = null;
    updateFields.payment_snap_token = null;
    updateFields.payment_redirect_url = null;
  }

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update(updateFields)
    .eq("id", orderId)
    .select("*, order_items(*)")
    .single();

  if (updateErr) {
    if (rollbackStock) await rollbackStock();
    throw new Error(updateErr.message);
  }
  return enrichOrderWithMedia(admin, updated);
}

function slugifyProductName(name) {
  const cleaned = String(name || "")
    .trim()
    .toLowerCase()
    .replace(/^cimoring\s+/i, "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `produk-${Date.now().toString(36)}`;
}

function buildUniqueSlug(baseSlug, existingSlugs) {
  if (!existingSlugs.has(baseSlug)) return baseSlug;
  let suffix = 2;
  while (existingSlugs.has(`${baseSlug}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

function parseVariantPayload(raw, { requireSizeLabel = true } = {}) {
  const sizeLabel = String(raw?.size_label ?? "").trim();
  if (requireSizeLabel && !sizeLabel) {
    throw new Error("Label ukuran wajib diisi (contoh: 200 g, 500 g, Bal 2 kg).");
  }
  if (sizeLabel.length > 60) {
    throw new Error("Label ukuran maksimal 60 karakter.");
  }

  const parsedWeight =
    raw?.weight_grams !== undefined && raw?.weight_grams !== ""
      ? Math.round(Number(raw.weight_grams))
      : 250;
  if (Number.isNaN(parsedWeight) || parsedWeight < 0) {
    throw new Error("Berat kemasan harus berupa angka minimal 0 gram.");
  }

  const parsedBase =
    raw?.base_price !== undefined && raw?.base_price !== ""
      ? Math.round(Number(raw.base_price))
      : 0;
  if (Number.isNaN(parsedBase) || parsedBase < 0) {
    throw new Error("Harga dasar harus berupa angka minimal 0.");
  }

  const parsedSell =
    raw?.sell_price !== undefined && raw?.sell_price !== ""
      ? Math.round(Number(raw.sell_price))
      : 0;
  if (Number.isNaN(parsedSell) || parsedSell < 0) {
    throw new Error("Harga jual web harus berupa angka minimal 0.");
  }

  const hasShopee =
    raw?.shopee_price !== undefined &&
    raw?.shopee_price !== "" &&
    raw?.shopee_price !== null;
  const parsedShopee = hasShopee ? Math.round(Number(raw.shopee_price)) : null;
  if (hasShopee && (Number.isNaN(parsedShopee) || parsedShopee < 0)) {
    throw new Error("Harga Shopee harus berupa angka minimal 0.");
  }

  const parsedStock =
    raw?.stock_qty !== undefined && raw?.stock_qty !== ""
      ? Math.round(Number(raw.stock_qty))
      : 0;
  if (Number.isNaN(parsedStock) || parsedStock < 0) {
    throw new Error("Jumlah stok harus berupa angka minimal 0.");
  }

  const stockNote =
    raw?.stock_note !== undefined
      ? String(raw.stock_note || "").trim() || null
      : null;

  return {
    size_label: sizeLabel,
    weight_grams: parsedWeight,
    base_price: parsedBase,
    sell_price: parsedSell,
    shopee_price: parsedShopee,
    stock_qty: parsedStock,
    is_available: parsedStock > 0,
    stock_note: stockNote,
  };
}

function sortProductVariants(variants = []) {
  return [...variants]
    .map(normalizeVariant)
    .sort((a, b) => Number(a.weight_grams ?? 0) - Number(b.weight_grams ?? 0));
}

export async function createProduct(payload) {
  const cleanName = String(payload?.name || "").trim();
  if (cleanName.length < 2) {
    throw new Error("Nama produk wajib diisi minimal 2 karakter.");
  }
  if (cleanName.length > 100) {
    throw new Error("Nama produk maksimal 100 karakter.");
  }

  const category = payload?.category === "hampers" ? "hampers" : "varian";
  const description = String(payload?.description || "").trim();
  const isActive =
    payload?.is_active !== undefined ? Boolean(payload.is_active) : true;

  const rawVariants = Array.isArray(payload?.variants) ? payload.variants : [];
  if (rawVariants.length === 0) {
    throw new Error("Tambahkan minimal 1 ukuran kemasan untuk produk baru.");
  }
  const parsedVariants = rawVariants.map((item) =>
    parseVariantPayload(item, { requireSizeLabel: true })
  );

  let validatedImage = null;
  if (payload?.imageFile?.fileBuffer) {
    validatedImage = validateImageUpload({
      fileBuffer: payload.imageFile.fileBuffer,
      mimeType: payload.imageFile.mimeType,
    });
  }

  const baseSlug = slugifyProductName(cleanName);

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const existingSlugs = new Set((db.products || []).map((p) => p.slug));
    const slug = buildUniqueSlug(baseSlug, existingSlugs);
    const maxSort = (db.products || []).reduce(
      (max, p) => Math.max(max, Number(p.sort_order ?? 0)),
      0
    );

    const productId = `prod-${slug}-${Date.now().toString(36)}`;
    const imageUrl = validatedImage
      ? validatedImage.toDataUrl()
      : String(payload?.image_url || "").trim() || DEFAULT_PRODUCT_IMAGE_URL;

    const createdVariants = parsedVariants.map((v, idx) => ({
      id: `var-${slug}-${Date.now().toString(36)}-${idx + 1}`,
      product_id: productId,
      ...v,
    }));

    const newProduct = {
      id: productId,
      slug,
      name: cleanName,
      category,
      description,
      image_url: imageUrl,
      is_active: isActive,
      sort_order: maxSort + 1,
      created_at: new Date().toISOString(),
      variants: sortProductVariants(createdVariants),
    };

    db.products.push(newProduct);
    await writeLocalDb(db);
    return newProduct;
  }

  const admin = createSupabaseAdminClient();
  const { data: existingRows, error: listErr } = await admin
    .from("products")
    .select("slug, sort_order");

  if (listErr) throw new Error(listErr.message);

  const existingSlugs = new Set((existingRows || []).map((p) => p.slug));
  const slug = buildUniqueSlug(baseSlug, existingSlugs);
  const maxSort = (existingRows || []).reduce(
    (max, p) => Math.max(max, Number(p.sort_order ?? 0)),
    0
  );

  let imageUrl =
    String(payload?.image_url || "").trim() || DEFAULT_PRODUCT_IMAGE_URL;
  let uploadedObjectPath = null;

  if (validatedImage) {
    uploadedObjectPath = `products/${slug}-${Date.now()}.${validatedImage.ext}`;
    const { publicUrl } = await uploadImageToBucket(admin, {
      bucket: "product-images",
      objectPath: uploadedObjectPath,
      fileBuffer: payload.imageFile.fileBuffer,
      mimeType: payload.imageFile.mimeType,
      isPublic: true,
    });
    imageUrl = publicUrl || DEFAULT_PRODUCT_IMAGE_URL;
  }

  const { data: productRow, error: prodErr } = await admin
    .from("products")
    .insert({
      slug,
      name: cleanName,
      category,
      description,
      image_url: imageUrl,
      is_active: isActive,
      sort_order: maxSort + 1,
    })
    .select("*")
    .single();

  if (prodErr) {
    if (uploadedObjectPath) {
      await removeStorageObjectQuietly(
        admin,
        "product-images",
        uploadedObjectPath
      );
    }
    throw new Error(prodErr.message);
  }

  const variantRowsToInsert = parsedVariants.map((v) => ({
    product_id: productRow.id,
    ...v,
  }));

  const { data: createdVariants, error: varErr } = await admin
    .from("product_variants")
    .insert(variantRowsToInsert)
    .select("*");

  if (varErr) {
    await admin.from("products").delete().eq("id", productRow.id);
    if (uploadedObjectPath) {
      await removeStorageObjectQuietly(
        admin,
        "product-images",
        uploadedObjectPath
      );
    }
    throw new Error(varErr.message);
  }

  return {
    ...productRow,
    variants: sortProductVariants(createdVariants || []),
  };
}

export async function deleteProduct(productId) {
  if (!productId) {
    throw new Error("ID produk wajib disertakan.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error("Produk tidak ditemukan.");
    const [removed] = db.products.splice(idx, 1);
    await writeLocalDb(db);
    return { deletedProductId: removed.id, name: removed.name };
  }

  const admin = createSupabaseAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("products")
    .select("id, name, image_url")
    .eq("id", productId)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!existing) throw new Error("Produk tidak ditemukan.");

  const { error: delErr } = await admin
    .from("products")
    .delete()
    .eq("id", productId);

  if (delErr) throw new Error(delErr.message);

  await removeStorageObjectQuietly(admin, "product-images", existing.image_url);
  return { deletedProductId: existing.id, name: existing.name };
}

export async function createVariant(productId, payload) {
  if (!productId) {
    throw new Error("ID produk wajib disertakan.");
  }
  const parsed = parseVariantPayload(payload, { requireSizeLabel: true });

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) throw new Error("Produk tidak ditemukan.");

    const newVariant = normalizeVariant({
      id: `var-${prod.slug}-${Date.now().toString(36)}`,
      product_id: prod.id,
      ...parsed,
    });
    prod.variants = sortProductVariants([...(prod.variants || []), newVariant]);
    await writeLocalDb(db);
    return newVariant;
  }

  const admin = createSupabaseAdminClient();
  const { data: prod, error: findErr } = await admin
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!prod) throw new Error("Produk tidak ditemukan.");

  const { data, error } = await admin
    .from("product_variants")
    .insert({
      product_id: productId,
      ...parsed,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return normalizeVariant(data);
}

export async function deleteVariant(variantId) {
  if (!variantId) {
    throw new Error("ID ukuran wajib disertakan.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    for (const prod of db.products) {
      const idx = (prod.variants || []).findIndex((v) => v.id === variantId);
      if (idx !== -1) {
        if ((prod.variants || []).length <= 1) {
          throw new Error(
            "Produk harus memiliki minimal 1 ukuran. Hapus produknya jika ingin menghapus seluruhnya."
          );
        }
        const [removed] = prod.variants.splice(idx, 1);
        await writeLocalDb(db);
        return {
          deletedVariantId: removed.id,
          productId: prod.id,
          sizeLabel: removed.size_label,
        };
      }
    }
    throw new Error("Varian ukuran tidak ditemukan.");
  }

  const admin = createSupabaseAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("product_variants")
    .select("id, product_id, size_label")
    .eq("id", variantId)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!existing) throw new Error("Varian ukuran tidak ditemukan.");

  const { count, error: countErr } = await admin
    .from("product_variants")
    .select("id", { count: "exact", head: true })
    .eq("product_id", existing.product_id);

  if (countErr) throw new Error(countErr.message);
  if ((count ?? 0) <= 1) {
    throw new Error(
      "Produk harus memiliki minimal 1 ukuran. Hapus produknya jika ingin menghapus seluruhnya."
    );
  }

  const { error: delErr } = await admin
    .from("product_variants")
    .delete()
    .eq("id", variantId);

  if (delErr) throw new Error(delErr.message);
  return {
    deletedVariantId: existing.id,
    productId: existing.product_id,
    sizeLabel: existing.size_label,
  };
}

export async function updateVariant(variantId, payload) {
  const hasStockQty =
    payload.stock_qty !== undefined && payload.stock_qty !== "";
  const parsedStockQty = hasStockQty
    ? Math.max(0, Math.round(Number(payload.stock_qty)))
    : undefined;
  if (hasStockQty && Number.isNaN(parsedStockQty)) {
    throw new Error("Jumlah stok harus berupa angka valid.");
  }

  const hasSizeLabel = payload.size_label !== undefined;
  const cleanSizeLabel = hasSizeLabel ? String(payload.size_label || "").trim() : undefined;
  if (hasSizeLabel && !cleanSizeLabel) {
    throw new Error("Label ukuran tidak boleh kosong.");
  }

  const hasWeight = payload.weight_grams !== undefined && payload.weight_grams !== "";
  const parsedWeight = hasWeight
    ? Math.max(0, Math.round(Number(payload.weight_grams)))
    : undefined;
  if (hasWeight && Number.isNaN(parsedWeight)) {
    throw new Error("Berat kemasan harus berupa angka valid.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    for (const prod of db.products) {
      const idx = (prod.variants || []).findIndex((v) => v.id === variantId);
      if (idx !== -1) {
        const cur = normalizeVariant(prod.variants[idx]);
        let nextStock = cur.stock_qty;
        if (parsedStockQty !== undefined) {
          nextStock = parsedStockQty;
        } else if (payload.is_available === false) {
          nextStock = 0;
        } else if (payload.is_available === true && nextStock === 0) {
          nextStock = 1;
        }

        prod.variants[idx] = {
          ...cur,
          size_label: cleanSizeLabel !== undefined ? cleanSizeLabel : cur.size_label,
          weight_grams: parsedWeight !== undefined ? parsedWeight : cur.weight_grams,
          stock_qty: nextStock,
          is_available: nextStock > 0,
          base_price:
            payload.base_price !== undefined
              ? Math.max(0, Math.round(Number(payload.base_price)))
              : cur.base_price,
          sell_price:
            payload.sell_price !== undefined
              ? Math.max(0, Math.round(Number(payload.sell_price)))
              : cur.sell_price,
          shopee_price:
            payload.shopee_price !== undefined
              ? payload.shopee_price === "" || payload.shopee_price === null
                ? null
                : Math.max(0, Math.round(Number(payload.shopee_price)))
              : cur.shopee_price,
          stock_note:
            payload.stock_note !== undefined
              ? String(payload.stock_note || "").trim() || null
              : cur.stock_note,
        };
        const updatedVariant = normalizeVariant(prod.variants[idx]);
        prod.variants = sortProductVariants(prod.variants);
        await writeLocalDb(db);
        return updatedVariant;
      }
    }
    throw new Error("Varian tidak ditemukan.");
  }

  const admin = createSupabaseAdminClient();
  const updates = {};
  if (cleanSizeLabel !== undefined) updates.size_label = cleanSizeLabel;
  if (parsedWeight !== undefined) updates.weight_grams = parsedWeight;
  if (parsedStockQty !== undefined) {
    updates.stock_qty = parsedStockQty;
    updates.is_available = parsedStockQty > 0;
  } else if (payload.is_available !== undefined) {
    if (!payload.is_available) {
      updates.stock_qty = 0;
      updates.is_available = false;
    } else {
      updates.is_available = true;
    }
  }
  if (payload.base_price !== undefined)
    updates.base_price = Math.max(0, Math.round(Number(payload.base_price)));
  if (payload.sell_price !== undefined)
    updates.sell_price = Math.max(0, Math.round(Number(payload.sell_price)));
  if (payload.shopee_price !== undefined) {
    updates.shopee_price =
      payload.shopee_price === "" || payload.shopee_price === null
        ? null
        : Math.max(0, Math.round(Number(payload.shopee_price)));
  }
  if (payload.stock_note !== undefined) {
    updates.stock_note = String(payload.stock_note || "").trim() || null;
  }

  const { data, error } = await admin
    .from("product_variants")
    .update(updates)
    .eq("id", variantId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return normalizeVariant(data);
}

export async function updateProduct(productId, payload) {
  let validatedImage = null;
  if (payload?.imageFile?.fileBuffer) {
    validatedImage = validateImageUpload({
      fileBuffer: payload.imageFile.fileBuffer,
      mimeType: payload.imageFile.mimeType,
    });
  }

  const nextCategory =
    payload.category !== undefined
      ? payload.category === "hampers"
        ? "hampers"
        : "varian"
      : undefined;

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.products.findIndex((p) => p.id === productId);
    if (idx === -1) throw new Error("Produk tidak ditemukan.");

    const cur = db.products[idx];
    let nextImageUrl = cur.image_url;
    if (validatedImage) {
      nextImageUrl = validatedImage.toDataUrl();
    } else if (payload.removeImage) {
      nextImageUrl = DEFAULT_PRODUCT_IMAGE_URL;
    } else if (payload.image_url !== undefined) {
      nextImageUrl =
        String(payload.image_url || "").trim() || DEFAULT_PRODUCT_IMAGE_URL;
    }

    const cleanName =
      payload.name !== undefined ? String(payload.name || "").trim() : cur.name;
    if (!cleanName || cleanName.length < 2) {
      throw new Error("Nama produk wajib diisi minimal 2 karakter.");
    }

    db.products[idx] = {
      ...cur,
      is_active:
        payload.is_active !== undefined
          ? Boolean(payload.is_active)
          : cur.is_active,
      name: cleanName,
      category: nextCategory !== undefined ? nextCategory : cur.category,
      description:
        payload.description !== undefined
          ? String(payload.description || "").trim()
          : cur.description,
      image_url: nextImageUrl,
      variants: sortProductVariants(cur.variants || []),
    };
    await writeLocalDb(db);
    return db.products[idx];
  }

  const admin = createSupabaseAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("products")
    .select("id, slug, image_url")
    .eq("id", productId)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!existing) throw new Error("Produk tidak ditemukan.");

  const updates = {};
  if (payload.is_active !== undefined) {
    updates.is_active = Boolean(payload.is_active);
  }
  if (payload.name !== undefined) {
    const cleanName = String(payload.name || "").trim();
    if (cleanName.length < 2) {
      throw new Error("Nama produk wajib diisi minimal 2 karakter.");
    }
    updates.name = cleanName;
  }
  if (nextCategory !== undefined) {
    updates.category = nextCategory;
  }
  if (payload.description !== undefined) {
    updates.description = String(payload.description || "").trim();
  }

  let uploadedObjectPath = null;
  let shouldDeletePrevImage = false;
  if (validatedImage) {
    uploadedObjectPath = `products/${existing.slug}-${Date.now()}.${validatedImage.ext}`;
    const { publicUrl } = await uploadImageToBucket(admin, {
      bucket: "product-images",
      objectPath: uploadedObjectPath,
      fileBuffer: payload.imageFile.fileBuffer,
      mimeType: payload.imageFile.mimeType,
      isPublic: true,
    });
    updates.image_url = publicUrl || DEFAULT_PRODUCT_IMAGE_URL;
    shouldDeletePrevImage = true;
  } else if (payload.removeImage) {
    updates.image_url = DEFAULT_PRODUCT_IMAGE_URL;
    shouldDeletePrevImage = true;
  } else if (payload.image_url !== undefined) {
    updates.image_url =
      String(payload.image_url || "").trim() || DEFAULT_PRODUCT_IMAGE_URL;
  }

  const { data, error } = await admin
    .from("products")
    .update(updates)
    .eq("id", productId)
    .select("*, product_variants(*)")
    .single();

  if (error) {
    if (uploadedObjectPath) {
      await removeStorageObjectQuietly(
        admin,
        "product-images",
        uploadedObjectPath
      );
    }
    throw new Error(error.message);
  }

  if (shouldDeletePrevImage) {
    await removeStorageObjectQuietly(admin, "product-images", existing.image_url);
  }

  const { product_variants, ...rest } = data;
  return { ...rest, variants: sortProductVariants(product_variants || []) };
}

export async function getBackendReadiness() {
  const supabaseConfigured = isSupabaseConfigured();
  const adminEmails = getAllowedAdminEmails();
  const midtransConfigured = Boolean(
    isRealEnvValue(process.env.MIDTRANS_SERVER_KEY) &&
      isRealEnvValue(process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY)
  );
  const midtransProduction =
    cleanEnvValue(process.env.MIDTRANS_IS_PRODUCTION) === "true";

  if (!supabaseConfigured) {
    return {
      supabaseConfigured: false,
      tablesReady: false,
      paymentEventsReady: false,
      bucketsReady: false,
      missingBuckets: ["product-images", "payment-proofs"],
      adminWhitelistConfigured: adminEmails.length > 0,
      adminEmailCount: adminEmails.length,
      midtransConfigured,
      midtransProduction,
      error: null,
    };
  }

  try {
    const admin = createSupabaseAdminClient();
    const [prodRes, evtRes, bucketRes] = await Promise.all([
      admin.from("products").select("id", { count: "exact", head: true }),
      admin.from("payment_events").select("id", { count: "exact", head: true }),
      admin.storage.listBuckets(),
    ]);

    const bucketNames = new Set((bucketRes.data || []).map((b) => b.name));
    const requiredBuckets = ["product-images", "payment-proofs"];
    const missingBuckets = requiredBuckets.filter((b) => !bucketNames.has(b));

    return {
      supabaseConfigured: true,
      tablesReady: !prodRes.error && prodRes.count !== null,
      paymentEventsReady: !evtRes.error && evtRes.count !== null,
      bucketsReady: !bucketRes.error && missingBuckets.length === 0,
      missingBuckets,
      adminWhitelistConfigured: adminEmails.length > 0,
      adminEmailCount: adminEmails.length,
      midtransConfigured,
      midtransProduction,
      error:
        prodRes.error?.message ||
        evtRes.error?.message ||
        bucketRes.error?.message ||
        null,
    };
  } catch (err) {
    return {
      supabaseConfigured: true,
      tablesReady: false,
      paymentEventsReady: false,
      bucketsReady: false,
      missingBuckets: ["product-images", "payment-proofs"],
      adminWhitelistConfigured: adminEmails.length > 0,
      adminEmailCount: adminEmails.length,
      midtransConfigured,
      midtransProduction,
      error: err.message,
    };
  }
}

export async function updateSiteSettings(payload) {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.settings = {
      ...db.settings,
      admin_whatsapp:
        payload.admin_whatsapp !== undefined
          ? String(payload.admin_whatsapp || "").trim()
          : db.settings.admin_whatsapp,
      bank_info:
        payload.bank_info !== undefined
          ? String(payload.bank_info || "").trim()
          : db.settings.bank_info,
      packing_fee:
        payload.packing_fee !== undefined
          ? Math.max(0, Math.round(Number(payload.packing_fee)))
          : db.settings.packing_fee,
      pirt_number:
        payload.pirt_number !== undefined
          ? String(payload.pirt_number || "").trim()
          : db.settings.pirt_number,
      halal_number:
        payload.halal_number !== undefined
          ? String(payload.halal_number || "").trim()
          : db.settings.halal_number,
    };
    await writeLocalDb(db);
    return withDefaultSettings(db.settings);
  }

  const admin = createSupabaseAdminClient();
  const updates = { updated_at: new Date().toISOString() };
  if (payload.admin_whatsapp !== undefined)
    updates.admin_whatsapp = String(payload.admin_whatsapp || "").trim();
  if (payload.bank_info !== undefined)
    updates.bank_info = String(payload.bank_info || "").trim();
  if (payload.packing_fee !== undefined)
    updates.packing_fee = Math.max(0, Math.round(Number(payload.packing_fee)));
  if (payload.pirt_number !== undefined)
    updates.pirt_number = String(payload.pirt_number || "").trim();
  if (payload.halal_number !== undefined)
    updates.halal_number = String(payload.halal_number || "").trim();

  const { data, error } = await admin
    .from("site_settings")
    .update(updates)
    .eq("id", 1)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return withDefaultSettings(data);
}

/**
 * Uploads or replaces the store QRIS image in public storage bucket product-images.
 */
export async function uploadStoreQrisImage({ fileBuffer, mimeType }) {
  const { ext, toDataUrl } = validateImageUpload({ fileBuffer, mimeType });

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.settings = {
      ...db.settings,
      qris_image_url: toDataUrl(),
      updated_at: new Date().toISOString(),
    };
    await writeLocalDb(db);
    return { settings: db.settings };
  }

  const admin = createSupabaseAdminClient();
  const { data: prev } = await admin
    .from("site_settings")
    .select("qris_image_url")
    .eq("id", 1)
    .maybeSingle();

  const objectPath = `qris/qris-cimofood-${Date.now()}.${ext}`;
  const { publicUrl } = await uploadImageToBucket(admin, {
    bucket: "product-images",
    objectPath,
    fileBuffer,
    mimeType,
    isPublic: true,
  });

  const { data, error } = await admin
    .from("site_settings")
    .update({
      qris_image_url: publicUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  await removeStorageObjectQuietly(
    admin,
    "product-images",
    prev?.qris_image_url
  );
  return { settings: data };
}

/**
 * Removes the configured store QRIS image and deletes the previous object quietly.
 */
export async function clearStoreQrisImage() {
  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    db.settings = {
      ...db.settings,
      qris_image_url: null,
      updated_at: new Date().toISOString(),
    };
    await writeLocalDb(db);
    return { settings: withDefaultSettings(db.settings) };
  }

  const admin = createSupabaseAdminClient();
  const { data: prev } = await admin
    .from("site_settings")
    .select("qris_image_url")
    .eq("id", 1)
    .maybeSingle();

  const { data, error } = await admin
    .from("site_settings")
    .update({
      qris_image_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  await removeStorageObjectQuietly(
    admin,
    "product-images",
    prev?.qris_image_url
  );
  return { settings: withDefaultSettings(data) };
}

/**
 * Attaches an admin 4-layer packing proof photo to an order in private bucket payment-proofs.
 */
export async function attachPackingProof({ orderId, fileBuffer, mimeType }) {
  if (!orderId) {
    throw new Error("ID pesanan wajib disertakan.");
  }
  const { ext, toDataUrl } = validateImageUpload({ fileBuffer, mimeType });

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error("Pesanan tidak ditemukan.");

    db.orders[idx].packing_proof_url = toDataUrl();
    db.orders[idx].updated_at = new Date().toISOString();
    await writeLocalDb(db);
    return { order: await enrichOrderWithMedia(null, db.orders[idx]) };
  }

  const admin = createSupabaseAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (findErr || !existing) throw new Error("Pesanan tidak ditemukan.");

  const storagePath = `packing/${existing.order_code}-${Date.now()}.${ext}`;
  await uploadImageToBucket(admin, {
    bucket: "payment-proofs",
    objectPath: storagePath,
    fileBuffer,
    mimeType,
  });

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      packing_proof_url: storagePath,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);
  await removeStorageObjectQuietly(
    admin,
    "payment-proofs",
    existing.packing_proof_url
  );
  return { order: await enrichOrderWithMedia(admin, updated) };
}

/**
 * Clears the 4-layer packing proof photo from an order.
 */
export async function clearPackingProof(orderId) {
  if (!orderId) {
    throw new Error("ID pesanan wajib disertakan.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error("Pesanan tidak ditemukan.");

    db.orders[idx].packing_proof_url = null;
    db.orders[idx].updated_at = new Date().toISOString();
    await writeLocalDb(db);
    return { order: await enrichOrderWithMedia(null, db.orders[idx]) };
  }

  const admin = createSupabaseAdminClient();
  const { data: existing, error: findErr } = await admin
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (findErr || !existing) throw new Error("Pesanan tidak ditemukan.");

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      packing_proof_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", existing.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);
  await removeStorageObjectQuietly(
    admin,
    "payment-proofs",
    existing.packing_proof_url
  );
  return { order: await enrichOrderWithMedia(admin, updated) };
}

const PRE_PAID_ORDER_STATUSES = [
  "menunggu_konfirmasi",
  "menunggu_pembayaran",
  "verifikasi_bayar",
  "dibayar",
];

async function recordMidtransEventSafely(admin, orderId, payload) {
  const gatewayOrderId = String(payload?.order_id || "");
  const txStatus = String(payload?.transaction_status || "unknown");
  const txId = payload?.transaction_id ? String(payload.transaction_id) : null;
  if (!admin || !gatewayOrderId) return;

  try {
    let query = admin
      .from("payment_events")
      .select("id", { count: "exact", head: true })
      .eq("gateway_order_id", gatewayOrderId)
      .eq("transaction_status", txStatus);
    if (txId) {
      query = query.eq("transaction_id", txId);
    }
    const { count } = await query;
    if (count && count > 0) return;

    await admin.from("payment_events").insert({
      order_id: orderId,
      provider: "midtrans",
      gateway_order_id: gatewayOrderId,
      transaction_id: txId,
      transaction_status: txStatus,
      payment_type: payload?.payment_type ? String(payload.payment_type) : null,
      gross_amount: Math.max(0, Math.round(Number(payload?.gross_amount || 0))),
      payload: payload || {},
    });
  } catch {
    // Jangan gagalkan update status order utama bila pencatatan event log bermasalah
  }
}

async function applyMidtransNotificationToOrder({ admin, order, payload }) {
  const txStatus = String(payload?.transaction_status || "").toLowerCase();
  const isPaid = isMidtransPaidStatus(payload);
  const isClosedAttempt = isMidtransClosedAttemptStatus(txStatus);
  const paidAmount = Math.round(Number(payload?.gross_amount || 0));

  if (
    isPaid &&
    paidAmount > 0 &&
    paidAmount !== Math.round(Number(order.total_amount || 0))
  ) {
    throw new Error(
      `Nominal pembayaran Midtrans (${paidAmount}) tidak cocok dengan tagihan order (${order.total_amount}).`
    );
  }

  const nextPaymentMethod =
    formatMidtransPaymentMethod(payload) || order.payment_method || null;
  const nextPaymentReference =
    extractMidtransReference(payload) || order.payment_reference || null;

  const updates = {
    payment_provider: "midtrans",
    payment_method: nextPaymentMethod,
    payment_reference: nextPaymentReference,
    updated_at: new Date().toISOString(),
  };

  if (isPaid) {
    if (PRE_PAID_ORDER_STATUSES.includes(order.status)) {
      updates.status = "dikemas";
    }
    updates.paid_at = order.paid_at || new Date().toISOString();
  } else if (isClosedAttempt && !order.paid_at) {
    updates.payment_snap_token = null;
    updates.payment_redirect_url = null;
  }

  if (!admin) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === order.id);
    if (idx === -1) throw new Error("Pesanan tidak ditemukan.");
    db.orders[idx] = { ...db.orders[idx], ...updates };
    await writeLocalDb(db);
    return {
      order: await enrichOrderWithMedia(null, db.orders[idx]),
      paid: isPaid,
      transactionStatus: txStatus,
    };
  }

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update(updates)
    .eq("id", order.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);
  await recordMidtransEventSafely(admin, order.id, payload);

  return {
    order: await enrichOrderWithMedia(admin, updated),
    paid: isPaid,
    transactionStatus: txStatus,
  };
}

/**
 * Creates or reuses a Midtrans Snap token for an order ready for payment.
 */
export async function createMidtransPaymentSession({
  orderCode,
  whatsapp,
  originUrl = "",
  forceNew = false,
}) {
  const cfg = getMidtransConfig();
  if (!cfg.configured) {
    throw new Error(
      "Kunci Midtrans belum dikonfigurasi pada environment variables."
    );
  }

  const { order } = await trackOrder(orderCode, whatsapp);
  if (order.status === "menunggu_konfirmasi") {
    throw new Error(
      "Admin belum mengonfirmasi stok dan ongkos kirim. Tunggu ongkir terisi sebelum membayar."
    );
  }
  if (order.status === "dibatalkan") {
    throw new Error("Pesanan ini sudah dibatalkan.");
  }
  if (["dibayar", "dikemas", "dikirim", "selesai"].includes(order.status)) {
    return {
      alreadyPaid: true,
      order,
      clientKey: cfg.clientKey,
      snapScriptUrl: cfg.snapScriptUrl,
    };
  }
  if (Number(order.total_amount || 0) <= 0) {
    throw new Error("Total tagihan pesanan belum valid.");
  }

  const admin = isSupabaseConfigured() ? createSupabaseAdminClient() : null;

  if (order.payment_order_id && order.payment_snap_token && !forceNew) {
    const existingStatus = await fetchMidtransTransactionStatus(
      order.payment_order_id
    );
    if (existingStatus) {
      if (isMidtransPaidStatus(existingStatus)) {
        const reconciled = await applyMidtransNotificationToOrder({
          admin,
          order,
          payload: existingStatus,
        });
        return {
          alreadyPaid: true,
          order: reconciled.order,
          clientKey: cfg.clientKey,
          snapScriptUrl: cfg.snapScriptUrl,
        };
      }
      const sameAmount =
        Math.round(Number(existingStatus.gross_amount || 0)) ===
        Math.round(Number(order.total_amount || 0));
      if (
        sameAmount &&
        !isMidtransClosedAttemptStatus(existingStatus.transaction_status)
      ) {
        return {
          alreadyPaid: false,
          token: order.payment_snap_token,
          redirectUrl: order.payment_redirect_url,
          gatewayOrderId: order.payment_order_id,
          clientKey: cfg.clientKey,
          snapScriptUrl: cfg.snapScriptUrl,
          order,
        };
      }
    } else {
      return {
        alreadyPaid: false,
        token: order.payment_snap_token,
        redirectUrl: order.payment_redirect_url,
        gatewayOrderId: order.payment_order_id,
        clientKey: cfg.clientKey,
        snapScriptUrl: cfg.snapScriptUrl,
        order,
      };
    }
  }

  const gatewayOrderId = `${order.order_code}-M${Date.now()
    .toString()
    .slice(-6)}`;
  const { token, redirectUrl } = await createMidtransSnapTransaction({
    order,
    gatewayOrderId,
    originUrl,
  });

  if (!admin) {
    const db = await readLocalDb();
    const idx = db.orders.findIndex((o) => o.id === order.id);
    if (idx !== -1) {
      db.orders[idx] = {
        ...db.orders[idx],
        payment_provider: "midtrans",
        payment_order_id: gatewayOrderId,
        payment_snap_token: token,
        payment_redirect_url: redirectUrl,
        updated_at: new Date().toISOString(),
      };
      await writeLocalDb(db);
      return {
        alreadyPaid: false,
        token,
        redirectUrl,
        gatewayOrderId,
        clientKey: cfg.clientKey,
        snapScriptUrl: cfg.snapScriptUrl,
        order: await enrichOrderWithMedia(null, db.orders[idx]),
      };
    }
  }

  const { data: updated, error: updateErr } = await admin
    .from("orders")
    .update({
      payment_provider: "midtrans",
      payment_order_id: gatewayOrderId,
      payment_snap_token: token,
      payment_redirect_url: redirectUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .select("*, order_items(*)")
    .single();

  if (updateErr) throw new Error(updateErr.message);

  return {
    alreadyPaid: false,
    token,
    redirectUrl,
    gatewayOrderId,
    clientKey: cfg.clientKey,
    snapScriptUrl: cfg.snapScriptUrl,
    order: await enrichOrderWithMedia(admin, updated),
  };
}

/**
 * Verifies an incoming Midtrans HTTP webhook notification and transitions paid orders to dikemas.
 */
export async function processMidtransWebhook(payload) {
  const { configured, serverKey } = getMidtransConfig();
  if (!configured) {
    throw new Error("Midtrans Server Key belum dikonfigurasi.");
  }

  if (!verifyMidtransSignature(payload, serverKey)) {
    const err = new Error("Signature webhook Midtrans tidak valid.");
    err.statusCode = 403;
    throw err;
  }

  const gatewayOrderId = String(payload?.order_id || "").trim();
  if (!gatewayOrderId) {
    throw new Error("order_id tidak ditemukan di payload Midtrans.");
  }

  if (!isSupabaseConfigured()) {
    const db = await readLocalDb();
    const found = db.orders.find(
      (o) =>
        o.payment_order_id === gatewayOrderId || o.order_code === gatewayOrderId
    );
    if (!found) {
      return { ok: true, ignored: true, reason: "order_not_found" };
    }
    const result = await applyMidtransNotificationToOrder({
      admin: null,
      order: found,
      payload,
    });
    return { ok: true, ...result };
  }

  const admin = createSupabaseAdminClient();
  let { data: found, error } = await admin
    .from("orders")
    .select("*, order_items(*)")
    .eq("payment_order_id", gatewayOrderId)
    .maybeSingle();

  if (!found && !error) {
    const fallbackRes = await admin
      .from("orders")
      .select("*, order_items(*)")
      .eq("order_code", gatewayOrderId)
      .maybeSingle();
    found = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) throw new Error(error.message);
  if (!found) {
    return { ok: true, ignored: true, reason: "order_not_found" };
  }

  const enriched = await enrichOrderWithMedia(admin, found);
  const result = await applyMidtransNotificationToOrder({
    admin,
    order: enriched,
    payload,
  });
  return { ok: true, ...result };
}

/**
 * Actively queries Midtrans Core API transaction status for buyer checkout reconciliation (ideal for localhost).
 */
export async function syncMidtransPaymentStatus({ orderCode, whatsapp }) {
  const { order } = await trackOrder(orderCode, whatsapp);
  if (!order.payment_order_id) {
    return { synced: false, order, transactionStatus: null };
  }

  const remoteStatus = await fetchMidtransTransactionStatus(
    order.payment_order_id
  );
  if (!remoteStatus) {
    return { synced: false, order, transactionStatus: null };
  }

  const admin = isSupabaseConfigured() ? createSupabaseAdminClient() : null;
  const reconciled = await applyMidtransNotificationToOrder({
    admin,
    order,
    payload: remoteStatus,
  });

  return {
    synced: true,
    order: reconciled.order,
    paid: reconciled.paid,
    transactionStatus: reconciled.transactionStatus,
  };
}
