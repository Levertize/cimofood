"use client";

import { useMemo, useSyncExternalStore } from "react";
import { ORDER_STATUS_META } from "./constants";

const RECENT_ORDERS_KEY = "cimofood_recent_orders_v1";
const RECENT_ORDERS_EVENT = "cimofood-recent-orders-change";
const NOTIFICATIONS_KEY = "cimofood_order_notifications_v1";
const NOTIFICATIONS_EVENT = "cimofood-order-notifications-change";
const LEGACY_CART_KEY = "cimofood_cart_v1";
const CART_EVENT = "cimofood-cart-change";
const MAX_RECENT_ORDERS = 10;
const MAX_NOTIFICATIONS = 20;

function subscribeRecentOrders(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(RECENT_ORDERS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(RECENT_ORDERS_EVENT, callback);
  };
}

function getRecentOrdersSnapshot() {
  try {
    return window.localStorage.getItem(RECENT_ORDERS_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function subscribeNotifications(callback) {
  window.addEventListener("storage", callback);
  window.addEventListener(NOTIFICATIONS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTIFICATIONS_EVENT, callback);
  };
}

function getNotificationsSnapshot() {
  try {
    return window.localStorage.getItem(NOTIFICATIONS_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function getEmptyServerSnapshot() {
  return "[]";
}

function writeRecentOrders(nextList) {
  try {
    window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

function readParsedRecentOrders() {
  try {
    const parsed = JSON.parse(getRecentOrdersSnapshot());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeNotifications(nextList) {
  try {
    window.localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new Event(NOTIFICATIONS_EVENT));
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
}

function readParsedNotifications() {
  try {
    const parsed = JSON.parse(getNotificationsSnapshot());
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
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
  orderCode,
  customerWhatsapp,
  status,
  title,
  message,
}) {
  if (!orderCode || !title) return null;
  const existing = readParsedNotifications();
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
  writeNotifications(next);
  return entry;
}

export function markNotificationRead(id) {
  const existing = readParsedNotifications();
  const next = existing.map((item) =>
    item.id === id ? { ...item, read: true } : item
  );
  writeNotifications(next);
}

export function markAllNotificationsRead() {
  const existing = readParsedNotifications();
  if (existing.every((item) => item.read)) return;
  writeNotifications(existing.map((item) => ({ ...item, read: true })));
}

export function clearOrderNotifications() {
  writeNotifications([]);
}

/**
 * Clears unscoped buyer notification/order caches and legacy cart key on logout.
 */
export function clearLocalBuyerCaches() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(NOTIFICATIONS_KEY);
  } catch {
    // Abaikan jika penyimpanan lokal tidak tersedia
  }
  try {
    window.localStorage.removeItem(RECENT_ORDERS_KEY);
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

export function useOrderNotifications() {
  const raw = useSyncExternalStore(
    subscribeNotifications,
    getNotificationsSnapshot,
    getEmptyServerSnapshot
  );

  return useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [raw]);
}

/**
 * Inserts or updates a buyer order entry in localStorage for quick client-side status tracking.
 * When `preserveOrder` is true, updates in place so newest orders stay first.
 * When `notifyOnChange` is true and status or packing photo changes, pushes an alert notification.
 */
export function upsertRecentOrder(
  order,
  paymentPreference,
  options = {}
) {
  if (!order?.order_code || !order?.customer_whatsapp) return null;
  const code = String(order.order_code).trim().toUpperCase();
  const existing = readParsedRecentOrders();
  const existingIdx = existing.findIndex((item) => item.orderCode === code);
  const previous = existingIdx !== -1 ? existing[existingIdx] : null;

  const hasPaymentProof = Boolean(
    order.payment_proof_signed_url || order.payment_proof_url
  );
  const hasPackingProof = Boolean(
    order.packing_proof_signed_url || order.packing_proof_url
  );

  const entry = {
    orderCode: code,
    customerWhatsapp: String(order.customer_whatsapp).trim(),
    customerName: order.customer_name || previous?.customerName || "",
    status: order.status || previous?.status || "menunggu_pembayaran",
    paymentMethod:
      order.payment_method ||
      previous?.paymentMethod ||
      (paymentPreference === "cod_tunai" ? "cod_tunai" : "qris"),
    paymentExpiresAt:
      order.payment_expires_at !== undefined
        ? order.payment_expires_at
        : previous?.paymentExpiresAt || null,
    cancelReason:
      order.cancel_reason !== undefined
        ? order.cancel_reason
        : previous?.cancelReason || null,
    hasPaymentProof:
      order.payment_proof_signed_url !== undefined ||
      order.payment_proof_url !== undefined
        ? hasPaymentProof
        : Boolean(previous?.hasPaymentProof),
    hasPackingProof:
      order.packing_proof_signed_url !== undefined ||
      order.packing_proof_url !== undefined
        ? hasPackingProof
        : Boolean(previous?.hasPackingProof),
    totalAmount: Number(order.total_amount ?? previous?.totalAmount ?? 0),
    shippingCost: Number(order.shipping_cost ?? previous?.shippingCost ?? 0),
    courier: order.courier || previous?.courier || "",
    trackingNumber: order.tracking_number || previous?.trackingNumber || null,
    paymentPreference:
      paymentPreference ||
      previous?.paymentPreference ||
      order.payment_method ||
      "qris",
    createdAt:
      order.created_at || previous?.createdAt || new Date().toISOString(),
    updatedAt: order.updated_at || new Date().toISOString(),
  };

  let createdNotification = null;
  if (options.notifyOnChange && previous) {
    const statusChanged = previous.status !== entry.status;
    const packingJustAdded = !previous.hasPackingProof && entry.hasPackingProof;

    if (statusChanged) {
      const copy = buildStatusTransitionCopy(order);
      createdNotification = pushOrderNotification({
        orderCode: code,
        customerWhatsapp: entry.customerWhatsapp,
        status: entry.status,
        title: copy.title,
        message: copy.message,
      });
    } else if (packingJustAdded) {
      createdNotification = pushOrderNotification({
        orderCode: code,
        customerWhatsapp: entry.customerWhatsapp,
        status: entry.status,
        title: `Foto bukti packing ${code} tersedia`,
        message:
          "Admin baru saja mengunggah foto dokumentasi packing aman 4 lapis untuk pesananmu.",
      });
    }
  }

  let next;
  if (options.preserveOrder && existingIdx !== -1) {
    next = existing.map((item, idx) => (idx === existingIdx ? entry : item));
  } else {
    next = [entry, ...existing.filter((item) => item.orderCode !== code)].slice(
      0,
      MAX_RECENT_ORDERS
    );
  }

  writeRecentOrders(next);
  return createdNotification;
}

/**
 * Removes an order code from local browser tracking history.
 */
export function removeRecentOrder(orderCode) {
  const cleanCode = String(orderCode || "").trim().toUpperCase();
  const existing = readParsedRecentOrders();
  writeRecentOrders(existing.filter((item) => item.orderCode !== cleanCode));
}

/**
 * React hook returning saved client orders ordered from newest to oldest.
 */
export function useRecentOrders() {
  const raw = useSyncExternalStore(
    subscribeRecentOrders,
    getRecentOrdersSnapshot,
    getEmptyServerSnapshot
  );

  return useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [raw]);
}

/**
 * Refreshes live statuses from the track endpoint without scrambling list order.
 * Returns { orders, notifications } where notifications holds newly triggered status-change alerts.
 */
export async function syncRecentOrderStatuses(orderRefs, options = {}) {
  if (!Array.isArray(orderRefs) || orderRefs.length === 0) {
    return { orders: [], notifications: [] };
  }
  const notifyOnChange = options.notifyOnChange !== false;
  const targets = orderRefs.slice(0, 6);
  const notifications = [];

  const results = await Promise.allSettled(
    targets.map(async (item) => {
      const res = await fetch(
        `/api/orders/track?code=${encodeURIComponent(
          item.orderCode
        )}&wa=${encodeURIComponent(item.customerWhatsapp)}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.order) {
        const notif = upsertRecentOrder(data.order, item.paymentPreference, {
          preserveOrder: true,
          notifyOnChange,
        });
        if (notif) notifications.push(notif);
        return data.order;
      }
      return null;
    })
  );

  const orders = results
    .map((r) => (r.status === "fulfilled" ? r.value : null))
    .filter(Boolean);

  return { orders, notifications };
}

/**
 * Compares server-fetched account orders against the last seen snapshot for that user
 * and pushes notifications when status transitions or a packing proof photo appears.
 */
export function reconcileAccountOrderNotifications(userId, orders, options = {}) {
  if (!userId || !Array.isArray(orders)) return [];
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
          orderCode: code,
          customerWhatsapp: order.customer_whatsapp || "",
          status: snapshot.status,
          title: copy.title,
          message: copy.message,
        });
        if (notif) created.push(notif);
      } else if (!prev.hasPackingProof && snapshot.hasPackingProof) {
        const notif = pushOrderNotification({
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
