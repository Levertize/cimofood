"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ORDER_STATUS_META } from "./constants";

const LEGACY_RECENT_ORDERS_KEY = "cimofood_recent_orders_v1";
const RECENT_ORDERS_EVENT = "cimofood-recent-orders-change";
const LEGACY_NOTIFICATIONS_KEY = "cimofood_order_notifications_v1";
const NOTIFICATIONS_KEY_PREFIX = "cimofood_order_notifications_v2_";
const NOTIFIED_KEYS_PREFIX = "cimofood_notified_keys_v1_";
const WELCOME_SEEDED_PREFIX = "cimofood_welcome_seeded_v1_";
const SEEN_ORDERS_PREFIX = "cimofood_seen_orders_v1_";
const ORDER_BROADCAST_CHANNEL = "cimofood-order-events";
const ORDER_PING_STORAGE_KEY = "cimofood_order_ping_v1";
export const NOTIFICATIONS_EVENT = "cimofood-order-notifications-change";
const LEGACY_CART_KEY = "cimofood_cart_v1";
const CART_EVENT = "cimofood-cart-change";
const MAX_NOTIFICATIONS = 30;
const MAX_DEDUPE_KEYS = 100;
const EMPTY_ARRAY = [];

const FIRST_SYNC_ALERT_STATUSES = new Set([
  "verifikasi_bayar",
  "dibayar",
  "dikemas",
  "dikirim",
  "selesai",
  "dibatalkan",
]);

function getNotificationsKey(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return null;
  return `${NOTIFICATIONS_KEY_PREFIX}${cleanId}`;
}

function getNotifiedKeysStorageKey(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return null;
  return `${NOTIFIED_KEYS_PREFIX}${cleanId}`;
}

function getWelcomeSeededKey(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return null;
  return `${WELCOME_SEEDED_PREFIX}${cleanId}`;
}

function getSeenOrdersKey(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return null;
  return `${SEEN_ORDERS_PREFIX}${cleanId}`;
}

function getEmptyServerSnapshot() {
  return "[]";
}

function readParsedNotifications(userId) {
  const key = getNotificationsKey(userId);
  if (!key || typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNotifications(userId, nextList, meta = {}) {
  const key = getNotificationsKey(userId);
  if (!key || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(nextList));
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_EVENT, {
        detail: {
          key,
          userId: String(userId).trim(),
          addedUnread: Boolean(meta.addedUnread),
        },
      })
    );
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

function readNotifiedKeys(userId) {
  const key = getNotifiedKeysStorageKey(userId);
  if (!key || typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordNotifiedKey(userId, dedupeKey) {
  const key = getNotifiedKeysStorageKey(userId);
  const cleanDedupeKey = String(dedupeKey || "").trim();
  if (!key || !cleanDedupeKey || typeof window === "undefined") return;
  try {
    const existing = readNotifiedKeys(userId);
    const next = [
      cleanDedupeKey,
      ...existing.filter((item) => item !== cleanDedupeKey),
    ].slice(0, MAX_DEDUPE_KEYS);
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

function inferNotificationTypeFromStatus(status) {
  if (status === "menunggu_pembayaran" || status === "menunggu_konfirmasi") {
    return "unpaid";
  }
  if (status === "verifikasi_bayar") return "verifying";
  if (status === "dibayar" || status === "dikemas") return "packing";
  if (status === "dikirim") return "shipping";
  if (status === "selesai") return "completed";
  if (status === "dibatalkan") return "cancelled";
  return "info";
}

function buildOrderHref(orderCode, customerWhatsapp) {
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  if (!cleanCode) return "";
  const cleanWa = String(customerWhatsapp || "").trim();
  return `/cek-pesanan?code=${encodeURIComponent(
    cleanCode
  )}&wa=${encodeURIComponent(cleanWa)}`;
}

function buildStatusTransitionCopy(order) {
  const code = String(order.order_code || "").trim().toUpperCase();
  const status = order.status;
  if (status === "verifikasi_bayar") {
    return {
      title: `Bukti bayar ${code} diterima`,
      message:
        "Bukti pembayaran QRIS kamu sedang diperiksa admin sebelum pengemasan.",
    };
  }
  if (status === "dikemas" || status === "dibayar") {
    return {
      title: `Pesanan ${code} sedang dikemas`,
      message:
        "Pembayaran dikonfirmasi. Tim CimoFood sedang mengemas pesanan dengan SOP 4 lapis.",
    };
  }
  if (status === "dikirim") {
    return {
      title: `Pesanan ${code} sedang dikirim`,
      message: order.tracking_number
        ? `Foto bukti packing tersedia. Nomor resi: ${order.tracking_number}.`
        : "Paket sudah difoto 4 lapis dan sedang dalam perjalanan menuju alamatmu.",
    };
  }
  if (status === "selesai") {
    return {
      title: `Pesanan ${code} selesai`,
      message: "Pesanan telah selesai diterima. Terima kasih sudah memesan!",
    };
  }
  if (status === "dibatalkan") {
    return {
      title: `Pesanan ${code} dibatalkan`,
      message:
        order.cancel_reason ||
        "Pesanan dibatalkan dan stok produk telah dikembalikan.",
    };
  }
  if (status === "menunggu_pembayaran") {
    return {
      title: `Menunggu pembayaran ${code}`,
      message:
        "Admin meminta unggah ulang bukti bayar QRIS yang jelas sebelum batas waktu berakhir.",
    };
  }
  const meta = ORDER_STATUS_META[status];
  return {
    title: `Update pesanan ${code}`,
    message: meta?.buyerNotice || `Status pesanan berubah menjadi ${status}.`,
  };
}

export function pushAccountNotification({
  userId,
  type = "info",
  title,
  message = "",
  href = "",
  orderCode = "",
  customerWhatsapp = "",
  status = "",
  dedupeKey = "",
} = {}) {
  if (typeof window === "undefined") return null;
  const cleanUserId = String(userId || "").trim();
  const cleanTitle = String(title || "").trim();
  if (!cleanUserId || !cleanTitle) return null;

  const cleanDedupeKey = String(dedupeKey || "").trim();
  const existing = readParsedNotifications(cleanUserId);

  if (cleanDedupeKey) {
    const seenKeys = readNotifiedKeys(cleanUserId);
    const alreadyExists =
      seenKeys.includes(cleanDedupeKey) ||
      existing.some((item) => item?.dedupeKey === cleanDedupeKey);
    if (alreadyExists) return null;
  }

  const cleanOrderCode = String(orderCode || "").trim().toUpperCase();
  const cleanWhatsapp = String(customerWhatsapp || "").trim();
  const cleanStatus = String(status || "").trim();
  const cleanType =
    String(type || "").trim() ||
    (cleanStatus ? inferNotificationTypeFromStatus(cleanStatus) : "info");
  const cleanHref =
    String(href || "").trim() ||
    (cleanOrderCode ? buildOrderHref(cleanOrderCode, cleanWhatsapp) : "");

  const entry = {
    id: `${cleanType}-${cleanOrderCode || "acct"}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    type: cleanType,
    title: cleanTitle,
    message: String(message || "").trim(),
    href: cleanHref,
    orderCode: cleanOrderCode,
    customerWhatsapp: cleanWhatsapp,
    status: cleanStatus,
    dedupeKey: cleanDedupeKey,
    createdAt: new Date().toISOString(),
    read: false,
  };

  if (cleanDedupeKey) {
    recordNotifiedKey(cleanUserId, cleanDedupeKey);
  }

  const next = [entry, ...existing].slice(0, MAX_NOTIFICATIONS);
  writeNotifications(cleanUserId, next, { addedUnread: true });
  return entry;
}

export function pushOrderNotification({
  userId,
  orderCode,
  customerWhatsapp = "",
  status = "menunggu_pembayaran",
  type,
  title,
  message = "",
  href = "",
  dedupeKey = "",
} = {}) {
  if (!userId || !orderCode || !title) return null;
  const cleanCode = String(orderCode).trim().toUpperCase();
  const cleanWhatsapp = String(customerWhatsapp || "").trim();
  const cleanStatus = String(status || "menunggu_pembayaran").trim();
  const resolvedType = type || inferNotificationTypeFromStatus(cleanStatus);
  const resolvedHref =
    String(href || "").trim() || buildOrderHref(cleanCode, cleanWhatsapp);

  return pushAccountNotification({
    userId,
    type: resolvedType,
    title,
    message,
    href: resolvedHref,
    orderCode: cleanCode,
    customerWhatsapp: cleanWhatsapp,
    status: cleanStatus,
    dedupeKey,
  });
}

export function markNotificationRead(id, userId) {
  if (!id || !userId) return;
  const existing = readParsedNotifications(userId);
  const next = existing.map((item) =>
    item.id === id ? { ...item, read: true } : item
  );
  writeNotifications(userId, next);
}

export function markAllNotificationsRead(userId) {
  if (!userId) return;
  const existing = readParsedNotifications(userId);
  if (existing.every((item) => item.read)) return;
  writeNotifications(
    userId,
    existing.map((item) => ({ ...item, read: true }))
  );
}

export function dismissNotification(id, userId) {
  if (!id || !userId) return;
  const existing = readParsedNotifications(userId);
  const next = existing.filter((item) => item.id !== id);
  if (next.length === existing.length) return;
  writeNotifications(userId, next);
}

export function clearOrderNotifications(userId) {
  if (!userId) return;
  writeNotifications(userId, []);
}

export function formatRelativeTimeId(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return "Baru saja";

  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin} mnt lalu`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Kemarin";

  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    }).format(date);
  } catch {
    return date.toLocaleDateString("id-ID");
  }
}

export function seedDefaultWelcomeNotifications(user, { force = false } = {}) {
  if (typeof window === "undefined") return [];
  const userId = typeof user === "string" ? user : user?.id;
  const seedKey = getWelcomeSeededKey(userId);
  if (!seedKey) return [];

  try {
    if (!force && window.localStorage.getItem(seedKey) === "1") {
      return [];
    }
    window.localStorage.setItem(seedKey, "1");
  } catch {
    // Tetap lanjutkan jika penyimpanan flag gagal
  }

  const defaults = [
    {
      type: "packing",
      title: "Info packing 4 lapis & batas bayar 24 jam",
      message:
        "Semua pesanan dikemas 4 lapis plus foto bukti sebelum kirim. Pembayaran QRIS berlaku 24 jam.",
      href: "/cek-pesanan",
      dedupeKey: "welcome:sop",
    },
    {
      type: "account",
      title: "Lengkapi alamat & titik COD default",
      message:
        "Simpan alamat di halaman Profil agar form checkout berikutnya langsung terisi otomatis.",
      href: "/akun",
      dedupeKey: "welcome:profile",
    },
    {
      type: "welcome",
      title: "Selamat datang di CimoFood!",
      message:
        "Akun kamu sudah aktif. Jelajahi 5 varian Cimoring asli Purwokerto dengan stok real-time di Katalog.",
      href: "/katalog",
      dedupeKey: "welcome:intro",
    },
  ];

  const created = [];
  for (const item of defaults) {
    const entry = pushAccountNotification({
      userId,
      ...item,
    });
    if (entry) created.unshift(entry);
  }
  return created;
}

export function broadcastOrderUpdate(payload = {}) {
  if (typeof window === "undefined") return;
  const eventPayload = {
    ...(payload && typeof payload === "object" ? payload : {}),
    ts: Date.now(),
    nonce: Math.random().toString(36).slice(2, 10),
  };

  if (typeof window.BroadcastChannel === "function") {
    try {
      const channel = new window.BroadcastChannel(ORDER_BROADCAST_CHANNEL);
      channel.postMessage(eventPayload);
      channel.close();
    } catch {
      // Abaikan jika BroadcastChannel tidak tersedia
    }
  }

  try {
    window.localStorage.setItem(
      ORDER_PING_STORAGE_KEY,
      JSON.stringify(eventPayload)
    );
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

export function subscribeOrderUpdateBroadcast(callback) {
  if (typeof window === "undefined" || typeof callback !== "function") {
    return () => {};
  }

  let lastNonce = "";
  function emitOnce(payload) {
    const nonce = payload?.nonce ? String(payload.nonce) : "";
    if (nonce && nonce === lastNonce) return;
    if (nonce) lastNonce = nonce;
    callback(payload || {});
  }

  let channel = null;
  if (typeof window.BroadcastChannel === "function") {
    try {
      channel = new window.BroadcastChannel(ORDER_BROADCAST_CHANNEL);
      channel.onmessage = (event) => {
        emitOnce(event?.data);
      };
    } catch {
      channel = null;
    }
  }

  function handleStorage(event) {
    if (event.key !== ORDER_PING_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      emitOnce(parsed);
    } catch {
      emitOnce({});
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener("storage", handleStorage);
    if (channel) {
      try {
        channel.close();
      } catch {
        // Abaikan error saat menutup channel
      }
    }
  };
}

/**
 * Purges legacy unscoped buyer notification/order/cart keys from localStorage.
 * Scoped v2 notification, seen-order, and dedupe keys are preserved across logout/login.
 */
export function clearLocalBuyerCaches() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_NOTIFICATIONS_KEY);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
  try {
    window.localStorage.removeItem(LEGACY_RECENT_ORDERS_KEY);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
  try {
    window.localStorage.removeItem(LEGACY_CART_KEY);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
  try {
    window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Abaikan jika event browser gagal dipicu
  }
}

export function useOrderNotifications(userId) {
  const storageKey = getNotificationsKey(userId);

  const subscribe = useCallback(
    (callback) => {
      if (!storageKey) return () => {};
      function handleStorage(event) {
        if (!event.key || event.key === storageKey) {
          callback();
        }
      }
      function handleCustom(event) {
        const changedKey = event?.detail?.key;
        if (!changedKey || changedKey === storageKey) {
          callback();
        }
      }
      window.addEventListener("storage", handleStorage);
      window.addEventListener(NOTIFICATIONS_EVENT, handleCustom);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(NOTIFICATIONS_EVENT, handleCustom);
      };
    },
    [storageKey]
  );

  const getSnapshot = useCallback(() => {
    if (!storageKey) return "[]";
    try {
      return window.localStorage.getItem(storageKey) || "[]";
    } catch {
      return "[]";
    }
  }, [storageKey]);

  const raw = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getEmptyServerSnapshot
  );

  return useMemo(() => {
    if (!storageKey) return EMPTY_ARRAY;
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : EMPTY_ARRAY;
    } catch {
      return EMPTY_ARRAY;
    }
  }, [storageKey, raw]);
}

/**
 * Legacy no-op: guest orders are no longer persisted to unscoped localStorage.
 */
export function upsertRecentOrder() {
  return null;
}

/**
 * Legacy no-op: guest orders are no longer persisted to unscoped localStorage.
 */
export function removeRecentOrder() {}

/**
 * Legacy compatibility hook: always returns an empty list because orders are account-scoped.
 */
export function useRecentOrders() {
  return EMPTY_ARRAY;
}

/**
 * Legacy no-op: guest order polling via unscoped localStorage has been removed.
 */
export async function syncRecentOrderStatuses() {
  return { orders: [], notifications: [] };
}

/**
 * Compares server-fetched account orders against the last seen snapshot for that user
 * and independently emits notifications for packing proofs, status transitions, and tracking numbers.
 */
export function reconcileAccountOrderNotifications(
  userId,
  orders,
  options = {}
) {
  if (!userId || !Array.isArray(orders) || typeof window === "undefined") {
    return [];
  }
  const notifyOnChange = options.notifyOnChange !== false;
  const storageKey = getSeenOrdersKey(userId);
  if (!storageKey) return [];

  let prevMap = null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        prevMap = parsed;
      }
    }
  } catch {
    prevMap = null;
  }

  const nextMap = {};
  const created = [];

  for (const order of orders) {
    if (!order?.order_code) continue;
    const code = String(order.order_code).trim().toUpperCase();
    const hasPackingProof = Boolean(
      order.packing_proof_signed_url || order.packing_proof_url
    );
    const trackingNumber = String(order.tracking_number || "").trim();
    const snapshot = {
      status: order.status || "menunggu_pembayaran",
      hasPackingProof,
      trackingNumber,
    };
    nextMap[code] = snapshot;

    if (!notifyOnChange) continue;

    const prev = prevMap && prevMap[code] ? prevMap[code] : null;
    const statusChanged = Boolean(prev && prev.status !== snapshot.status);
    const firstSyncAlert =
      !prev && FIRST_SYNC_ALERT_STATUSES.has(snapshot.status);

    if ((!prev || !prev.hasPackingProof) && snapshot.hasPackingProof) {
      const proofNotif = pushOrderNotification({
        userId,
        orderCode: code,
        customerWhatsapp: order.customer_whatsapp || "",
        status: snapshot.status,
        type: "packing_proof",
        title: `Foto bukti packing 4 lapis ${code} tersedia`,
        message:
          "Admin baru saja mengunggah foto dokumentasi kemasan 4 lapis. Cek fotonya di Pesanan Saya.",
        dedupeKey: `order:${code}:packing_proof`,
      });
      if (proofNotif) created.push(proofNotif);
    }

    if (statusChanged || firstSyncAlert) {
      const copy = buildStatusTransitionCopy(order);
      const statusNotif = pushOrderNotification({
        userId,
        orderCode: code,
        customerWhatsapp: order.customer_whatsapp || "",
        status: snapshot.status,
        type: inferNotificationTypeFromStatus(snapshot.status),
        title: copy.title,
        message: copy.message,
        dedupeKey: `order:${code}:status:${snapshot.status}`,
      });
      if (statusNotif) created.push(statusNotif);
    }

    if (
      prev &&
      !statusChanged &&
      snapshot.status === "dikirim" &&
      !prev.trackingNumber &&
      snapshot.trackingNumber
    ) {
      const trackingNotif = pushOrderNotification({
        userId,
        orderCode: code,
        customerWhatsapp: order.customer_whatsapp || "",
        status: snapshot.status,
        type: "shipping",
        title: `Nomor resi ${code} tersedia`,
        message: `Paket sedang dikirim dengan nomor resi ${snapshot.trackingNumber}. Pantau detailnya di Pesanan Saya.`,
        dedupeKey: `order:${code}:resi:${snapshot.trackingNumber}`,
      });
      if (trackingNotif) created.push(trackingNotif);
    }
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(nextMap));
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }

  return created;
}

/**
 * Converts a database order row into the compact summary shape used by header banners and filters.
 */
export function toOrderSummaryItem(order) {
  if (!order?.order_code) return null;
  return {
    orderCode: String(order.order_code).trim().toUpperCase(),
    customerWhatsapp: String(order.customer_whatsapp || "").trim(),
    customerName: order.customer_name || "",
    status: order.status || "menunggu_pembayaran",
    paymentMethod: order.payment_method || "qris",
    paymentExpiresAt: order.payment_expires_at || null,
    cancelReason: order.cancel_reason || null,
    hasPaymentProof: Boolean(
      order.payment_proof_signed_url || order.payment_proof_url
    ),
    hasPackingProof: Boolean(
      order.packing_proof_signed_url || order.packing_proof_url
    ),
    totalAmount: Number(order.total_amount || 0),
    shippingCost: Number(order.shipping_cost || 0),
    courier: order.courier || "",
    trackingNumber: order.tracking_number || null,
    paymentPreference: order.payment_method || "qris",
    createdAt: order.created_at || new Date().toISOString(),
    updatedAt: order.updated_at || order.created_at || new Date().toISOString(),
  };
}
