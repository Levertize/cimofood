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
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let rand = "";
  for (let i = 0; i < 4; i += 1) {
    rand += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CF-${y}${m}${d}-${rand}`;
}

export function getCourierTrackingUrl(courier) {
  const key = String(courier || "").trim().toLowerCase();
  if (key.includes("j&t") || key === "jnt") {
    return "https://jet.co.id/track";
  }
  if (key.includes("jne")) {
    return "https://www.jne.co.id/id/tracking/trace";
  }
  if (key.includes("anteraja")) {
    return "https://anteraja.id/id/tracking";
  }
  return null;
}

export function extractBankAccountNumber(bankInfo) {
  const raw = String(bankInfo || "").trim();
  if (!raw) return null;
  const match = raw.match(/(?:\d[\s-]?){8,22}/);
  if (!match) return null;
  const digits = match[0].replace(/\D/g, "");
  return digits.length >= 8 ? digits : null;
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

  const lines = [
    `Halo Admin CimoFood, saya mau konfirmasi stok dan ongkir pesanan:`,
    `Kode Order: ${order.order_code}`,
    `Nama: ${order.customer_name}`,
    `WhatsApp: ${order.customer_whatsapp}`,
    `Alamat: ${order.shipping_address}`,
    `Kurir Pilihan: ${order.courier}`,
    "",
    "Rincian Produk:",
    itemLines,
    "",
    `Subtotal Produk: ${formatRupiah(order.subtotal_sell)}`,
    `Biaya Packing Aman: ${formatRupiah(order.packing_fee)}`,
    order.notes ? `Catatan: ${order.notes}` : null,
    "",
    "Mohon info ketersediaan stok dan total ongkirnya ya, terima kasih.",
  ].filter((line) => line !== null);

  return lines.join("\n");
}

export function buildWhatsAppOrderUrl(order, adminWhatsapp) {
  const cleanAdmin = normalizeWhatsapp(adminWhatsapp);
  if (!cleanAdmin) return null;
  const text = buildOrderConfirmationText(order);
  return `https://wa.me/${cleanAdmin}?text=${encodeURIComponent(text)}`;
}

export function buildBuyerUpdateWhatsAppUrl({
  order,
  shippingCost = 0,
  status = "",
  trackingNumber = "",
  siteOrigin = "",
}) {
  if (!order?.customer_whatsapp) return "#";
  const cleanBuyer = normalizeWhatsapp(order.customer_whatsapp);
  const cleanShipping = Math.max(0, Math.round(Number(shippingCost || 0)));
  const total =
    Number(order.subtotal_sell || 0) +
    Number(order.packing_fee || 0) +
    cleanShipping;
  const effectiveStatus = status || order.status;
  const cleanTracking = String(trackingNumber || "").trim();
  const baseOrigin = String(siteOrigin || "")
    .trim()
    .replace(/\/$/, "");
  const orderLink = baseOrigin
    ? `${baseOrigin}/cek-pesanan?code=${encodeURIComponent(
        order.order_code
      )}&wa=${encodeURIComponent(order.customer_whatsapp)}`
    : "";

  let lines = [];

  if (
    effectiveStatus === "menunggu_pembayaran" ||
    effectiveStatus === "menunggu_konfirmasi"
  ) {
    lines = [
      `Halo Kak ${order.customer_name}, stok pesanan CimoFood (${order.order_code}) tersedia.`,
      "",
      `Subtotal Produk: ${formatRupiah(order.subtotal_sell)}`,
      `Packing Aman 4 Lapis: ${formatRupiah(order.packing_fee)}`,
      `Ongkir (${order.courier}): ${formatRupiah(cleanShipping)}`,
      `Total Tagihan: ${formatRupiah(total)}`,
      orderLink
        ? `\nSilakan buka link berikut untuk langsung membayar (QRIS / E-Wallet / Transfer) dan memantau pesanan:\n${orderLink}`
        : null,
    ];
  } else if (effectiveStatus === "dikemas" || effectiveStatus === "dibayar") {
    lines = [
      `Halo Kak ${order.customer_name}, pembayaran pesanan CimoFood (${order.order_code}) sebesar ${formatRupiah(
        total
      )} sudah kami terima.`,
      `Saat ini pesanan sedang kami kemas dengan SOP pengaman 4 lapis sebelum diserahkan ke ${order.courier}.`,
      orderLink ? `\nPantau progres dan foto packing di:\n${orderLink}` : null,
    ];
  } else if (effectiveStatus === "dikirim") {
    lines = [
      `Halo Kak ${order.customer_name}, paket CimoFood (${order.order_code}) sudah diserahkan ke kurir ${order.courier}.`,
      cleanTracking ? `Nomor Resi: ${cleanTracking}` : null,
      orderLink
        ? `\nCek foto bukti packing, status pengiriman, dan konfirmasi penerimaan di:\n${orderLink}`
        : null,
    ];
  } else {
    lines = [
      `Halo Kak ${order.customer_name}, pembaruan pesanan CimoFood (${order.order_code}): total tagihan ${formatRupiah(
        total
      )}.`,
      cleanTracking ? `Nomor Resi (${order.courier}): ${cleanTracking}` : null,
      orderLink ? `\nDetail pesanan:\n${orderLink}` : null,
    ];
  }

  const text = lines.filter(Boolean).join("\n");
  return `https://wa.me/${cleanBuyer}?text=${encodeURIComponent(text)}`;
}

export function calculateSalesSummary(orders) {
  const valid = (orders || []).filter((o) => o.status !== "dibatalkan");
  const completed = valid.filter((o) =>
    ["dibayar", "dikemas", "dikirim", "selesai"].includes(o.status)
  );

  let grossRevenue = 0;
  let totalBaseDueToCimoring = 0;
  let totalPackingCollected = 0;
  let totalPaymentFees = 0;

  for (const order of completed) {
    grossRevenue += Number(order.total_amount || 0);
    totalBaseDueToCimoring += Number(order.subtotal_base || 0);
    totalPackingCollected += Number(order.packing_fee || 0);
    totalPaymentFees += Math.max(0, Number(order.payment_fee || 0));
  }

  const totalShipping = completed.reduce(
    (sum, o) => sum + Number(o.shipping_cost || 0),
    0
  );
  // Ujrah kotor dikurangi potongan MDR payment gateway menghasilkan ujrah bersih dasar infak 2,5%
  const totalUjrahGross = completed.reduce(
    (sum, o) =>
      sum +
      Math.max(0, Number(o.subtotal_sell || 0) - Number(o.subtotal_base || 0)),
    0
  );
  const totalUjrahNet = Math.max(0, totalUjrahGross - totalPaymentFees);
  const estimatedInfaq = Math.round(totalUjrahNet * 0.025);

  return {
    totalOrders: valid.length,
    paidOrdersCount: completed.length,
    grossRevenue,
    totalBaseDueToCimoring,
    totalUjrahGross,
    totalPaymentFees,
    totalUjrahNet,
    estimatedInfaq,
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
    "Kurir",
    "Status",
    "Subtotal Jual",
    "Harga Dasar Cimoring",
    "Ujrah Kotor",
    "Biaya Gateway (MDR)",
    "Ujrah Bersih",
    "Biaya Packing",
    "Ongkir",
    "Total Bayar",
    "Metode Bayar",
    "No Resi",
    "Kode Referral",
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? "").replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = (orders || []).map((o) => {
    const ujrahGross = Math.max(
      0,
      Number(o.subtotal_sell || 0) - Number(o.subtotal_base || 0)
    );
    const fee = Math.max(0, Number(o.payment_fee || 0));
    const ujrahNet = Math.max(0, ujrahGross - fee);
    return [
      o.order_code,
      o.created_at,
      o.customer_name,
      o.customer_whatsapp,
      o.courier,
      o.status,
      o.subtotal_sell,
      o.subtotal_base,
      ujrahGross,
      fee,
      ujrahNet,
      o.packing_fee,
      o.shipping_cost,
      o.total_amount,
      o.payment_method || (o.payment_proof_url ? "Transfer/QRIS Manual" : ""),
      o.tracking_number || "",
      o.referral_code || "",
    ]
      .map(escapeCsv)
      .join(",");
  });

  return [headers.map(escapeCsv).join(","), ...rows].join("\n");
}
