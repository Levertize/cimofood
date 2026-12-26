"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ORDER_STATUS_META } from "./constants";

const LEGACY_RECENT_ORDERS_KEY = "cimofood_recent_orders_v1";
const RECENT_ORDERS_EVENT = "cimofood-recent-orders-change";
const LEGACY_NOTIFICATIONS_KEY = "cimofood_order_notifications_v1";
const NOTIFICATIONS_KEY_PREFIX = "cimofood_order_notifications_v2_";
const NOTIFICATIONS_EVENT = "cimofood-order-notifications-change";
const LEGACY_CART_KEY = "cimofood_cart_v1";
const CART_EVENT = "cimofood-cart-change";
const MAX_NOTIFICATIONS = 20;
const EMPTY_ARRAY = [];

function getNotificationsKey(userId) {
  const cleanId = String(userId || "").trim();
  if (!cleanId) return null;
  return `${NOTIFICATIONS_KEY_PREFIX}${cleanId}`;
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

function writeNotifications(userId, nextList) {
  const key = getNotificationsKey(userId);
  if (!key || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(nextList));
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_EVENT, { detail: { key } })
    );
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

function buildStatusTransitionCopy(order) {
  const code = order.order_code;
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

export function pushOrderNotification({
  userId,
  orderCode,
  customerWhatsapp,
  status,
  title,
  message,
} = {}) {
  if (!userId || !orderCode || !title) return null;
  const existing = readParsedNotifications(userId);
  const entry = {
    id: `${orderCode}-${status}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`,
    orderCode: String(orderCode).trim().toUpperCase(),
    customerWhatsapp: String(customerWhatsapp || "").trim(),
    status: status || "menunggu_pembayaran",
    title,
    message: message || "",
    createdAt: new Date().toISOString(),
    read: false,
  };
  const next = [entry, ...existing].slice(0, MAX_NOTIFICATIONS);
  writeNotifications(userId, next);
  return entry;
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

export function clearOrderNotifications(userId) {
  if (!userId) return;
  writeNotifications(userId, []);
}

/**
 * Purges legacy unscoped buyer notification/order/cart keys from localStorage.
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
 * and pushes notifications when status transitions or a packing proof photo appears.
 */
export function reconcileAccountOrderNotifications(userId, orders, options = {}) {
  if (!userId || !Array.isArray(orders) || typeof window === "undefined") {
    return [];
  }
  const notifyOnChange = options.notifyOnChange !== false;
  const storageKey = `cimofood_seen_orders_v1_${userId}`;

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
    const snapshot = {
      status: order.status || "menunggu_pembayaran",
      hasPackingProof,
    };
    nextMap[code] = snapshot;

    if (notifyOnChange && prevMap && prevMap[code]) {
      const prev = prevMap[code];
      if (prev.status !== snapshot.status) {
        const copy = buildStatusTransitionCopy(order);
        const notif = pushOrderNotification({
          userId,
          orderCode: code,
          customerWhatsapp: order.customer_whatsapp || "",
          status: snapshot.status,
          title: copy.title,
          message: copy.message,
        });
        if (notif) created.push(notif);
      } else if (!prev.hasPackingProof && snapshot.hasPackingProof) {
        const notif = pushOrderNotification({
          userId,
          orderCode: code,
          customerWhatsapp: order.customer_whatsapp || "",
          status: snapshot.status,
          title: `Foto bukti packing ${code} tersedia`,
          message:
            "Admin baru saja mengunggah foto dokumentasi packing aman 4 lapis untuk pesananmu.",
        });
        if (notif) created.push(notif);
      }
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
