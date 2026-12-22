import { COURIERS, ORDER_STATUS_META, PAYMENT_METHODS } from "./constants";

export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function normalizeWhatsapp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export function generateOrderCode() {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CF-${y}${m}${d}-${rand}`;
}

export function getCourierLabel(courierId) {
  const found = COURIERS.find((c) => c.id === courierId);
  return found ? found.label : courierId || "COD Area Dekat (Purwokerto & Sekitarnya)";
}

export function getPaymentMethodLabel(paymentMethodId) {
  const normalized = String(paymentMethodId || "").toLowerCase();
  if (normalized === "cod_tunai") {
    return PAYMENT_METHODS[1].shortLabel;
  }
  if (normalized === "qris" || !normalized) {
    return PAYMENT_METHODS[0].shortLabel;
  }
  const found = PAYMENT_METHODS.find((m) => m.id === normalized);
  return found ? found.shortLabel : paymentMethodId;
}

export function buildOrderConfirmationText(order) {
  const itemLines = (order.items || [])
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.product_name} (${item.size_label}) x${item.quantity} = ${formatRupiah(
          item.unit_sell_price * item.quantity
        )}`
    )
    .join("\n");

  const courierLabel = getCourierLabel(order.courier);
  const isOutOfTown = order.courier === "Luar Kota via Shopee";
  const totalEstimate =
    Number(order.subtotal_sell || 0) +
    Number(order.packing_fee || 0) +
    Number(order.shipping_cost || 0);

  const lines = [
    "Halo Admin CimoFood, apakah produk ini masih ada?",
    "",
    `Kode Pesanan: ${order.order_code}`,
    `Nama: ${order.customer_name}`,
    `No. WhatsApp: ${order.customer_whatsapp}`,
    `Pengantaran: ${courierLabel}`,
    "",
    "Rincian Produk:",
    itemLines,
    "",
    `Subtotal Produk: ${formatRupiah(order.subtotal_sell)}`,
    `Biaya Packing Aman: ${formatRupiah(order.packing_fee)}`,
    isOutOfTown
      ? `Estimasi Total (belum ongkir Shopee): ${formatRupiah(totalEstimate)}`
      : `Total Estimasi: ${formatRupiah(totalEstimate)}`,
    order.notes ? `Catatan: ${order.notes}` : null,
    "",
    isOutOfTown
      ? "Mohon info ketersediaan stok, ongkir Shopee, dan konfirmasi pembayaran via QRIS ya, terima kasih."
      : "Mohon info ketersediaan stok dan jadwal COD-nya ya, terima kasih.",
  ].filter((line) => line !== null);

  return lines.join("\n");
}

export function buildWhatsAppOrderUrl(order, adminWhatsapp) {
  const cleanAdmin = normalizeWhatsapp(adminWhatsapp);
  if (!cleanAdmin) return null;
  const text = buildOrderConfirmationText(order);
  return `https://wa.me/${cleanAdmin}?text=${encodeURIComponent(text)}`;
}

export function calculateSalesSummary(orders) {
  const all = orders || [];
  const valid = all.filter((o) => o.status !== "dibatalkan");
  const unpaidOrdersCount = all.filter((o) =>
    ["menunggu_pembayaran", "menunggu_konfirmasi"].includes(o.status)
  ).length;
  const verifyOrdersCount = all.filter(
    (o) => o.status === "verifikasi_bayar"
  ).length;
  const packingOrdersCount = all.filter((o) =>
    ["dibayar", "dikemas"].includes(o.status)
  ).length;
  const shippingOrdersCount = all.filter((o) => o.status === "dikirim").length;
  const pendingOrdersCount = unpaidOrdersCount + verifyOrdersCount;
  const processingOrdersCount = packingOrdersCount + shippingOrdersCount;
  const canceledOrdersCount = all.filter(
    (o) => o.status === "dibatalkan"
  ).length;

  // Omzet dan ujrah hanya dihitung dari pesanan yang sudah ditandai selesai.
  const completed = valid.filter((o) => o.status === "selesai");

  let grossRevenue = 0;
  let totalBaseDueToCimoring = 0;
  let totalPackingCollected = 0;

  for (const order of completed) {
    grossRevenue += Number(order.total_amount || 0);
    totalBaseDueToCimoring += Number(order.subtotal_base || 0);
    totalPackingCollected += Number(order.packing_fee || 0);
  }

  const totalShipping = completed.reduce(
    (sum, o) => sum + Number(o.shipping_cost || 0),
    0
  );
  const totalUjrahGross = completed.reduce(
    (sum, o) =>
      sum + Math.max(0, Number(o.subtotal_sell || 0) - Number(o.subtotal_base || 0)),
    0
  );

  return {
    totalOrders: valid.length,
    unpaidOrdersCount,
    verifyOrdersCount,
    packingOrdersCount,
    shippingOrdersCount,
    pendingOrdersCount,
    processingOrdersCount,
    completedOrdersCount: completed.length,
    canceledOrdersCount,
    paidOrdersCount: completed.length,
    grossRevenue,
    totalBaseDueToCimoring,
    totalUjrahGross,
    totalPackingCollected,
    totalShipping,
  };
}

export function ordersToCsv(orders) {
  const headers = [
    "Kode Order",
    "Tanggal",
    "Nama Pembeli",
    "WhatsApp",
    "Pengantaran",
    "Status",
    "Subtotal Jual",
    "Harga Dasar Cimoring",
    "Ujrah Kotor",
    "Biaya Packing",
    "Ongkir",
    "Total Bayar",
    "No Resi",
    "Kode Referral",
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? "").replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = (orders || []).map((o) => {
    const ujrah = Number(o.subtotal_sell || 0) - Number(o.subtotal_base || 0);
    const statusLabel = ORDER_STATUS_META[o.status]?.shortLabel || o.status;
    return [
      o.order_code,
      o.created_at,
      o.customer_name,
      o.customer_whatsapp,
      getCourierLabel(o.courier),
      statusLabel,
      o.subtotal_sell,
      o.subtotal_base,
      ujrah,
      o.packing_fee,
      o.shipping_cost,
      o.total_amount,
      o.tracking_number || "",
      o.referral_code || "",
    ]
      .map(escapeCsv)
      .join(",");
  });

  return [headers.map(escapeCsv).join(","), ...rows].join("\n");
}
