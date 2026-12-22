export const DEFAULT_QRIS_IMAGE_URL = "/images/qris-toko-andreas.jpg";
export const DEFAULT_PRODUCT_IMAGE_URL = "/placeholders/product-placeholder.svg";
export const LOW_STOCK_THRESHOLD = 5;
export const PAYMENT_DEADLINE_HOURS = 24;

export const PAYMENT_METHODS = [
  {
    id: "qris",
    label: "QRIS TOKO ANDREAS (Bayar di Awal)",
    shortLabel: "QRIS TOKO ANDREAS",
    badge: "Batas Bayar 24 Jam",
    description:
      "Scan QRIS resmi lalu unggah bukti bayar di website dalam 24 jam. Setelah diverifikasi admin, pesanan langsung dikemas 4 lapis.",
  },
  {
    id: "cod_tunai",
    label: "Bayar Tunai di Tempat (COD)",
    shortLabel: "COD Tunai",
    badge: "Khusus Purwokerto",
    description:
      "Bayar tunai langsung ke kurir saat paket tiba di titik COD. Pesanan tidak perlu bukti QRIS dan langsung masuk tahap pengemasan 4 lapis.",
  },
];

export const PRODUCT_CATEGORIES = [
  { id: "varian", label: "Varian Rasa" },
  { id: "hampers", label: "Paket Hampers" },
];

export const DEFAULT_VARIANT_PRESETS = {
  varian: [
    {
      size_label: "200 g",
      weight_grams: 200,
      base_price: 10000,
      sell_price: 12500,
      shopee_price: "",
      stock_qty: 20,
    },
    {
      size_label: "250 g",
      weight_grams: 250,
      base_price: 15000,
      sell_price: 18000,
      shopee_price: "",
      stock_qty: 20,
    },
    {
      size_label: "500 g",
      weight_grams: 500,
      base_price: 20000,
      sell_price: 24000,
      shopee_price: "",
      stock_qty: 20,
    },
    {
      size_label: "Bal 2 kg",
      weight_grams: 2000,
      base_price: 45000,
      sell_price: 49500,
      shopee_price: "",
      stock_qty: 20,
    },
  ],
  hampers: [
    {
      size_label: "Bundling 3 Rasa",
      weight_grams: 750,
      base_price: 60000,
      sell_price: 78000,
      shopee_price: "",
      stock_qty: 20,
    },
  ],
};

export const COURIERS = [
  {
    id: "COD Area Dekat",
    label: "COD Area Dekat (Purwokerto & Sekitarnya)",
    badge: "Bayar di Tempat / QRIS",
    eta: "Sesuai alamat & jadwal antar",
    description:
      "Diantar langsung untuk area Purwokerto dan sekitarnya. Pembayaran bisa tunai saat barang diterima atau scan QRIS TOKO ANDREAS langsung di website.",
  },
  {
    id: "Luar Kota via Shopee",
    label: "Luar Kota / Luar Provinsi (via Shopee)",
    badge: "Bayar via QRIS Web",
    eta: "Mengikuti ekspedisi Shopee",
    description:
      "Scan QRIS TOKO ANDREAS lalu unggah bukti bayar langsung di website. Setelah terverifikasi, tim mengemas 4 lapis dan mengirimkan pesanan lewat Shopee.",
  },
];

export const ORDER_STATUS_META = {
  menunggu_pembayaran: {
    label: "Belum Bayar (Batas 24 Jam)",
    shortLabel: "Belum Bayar",
    tone: "amber",
    buyerTitle: "Menunggu Pembayaran QRIS",
    buyerNotice:
      "Segera scan QRIS TOKO ANDREAS dan unggah bukti bayar sebelum batas waktu 24 jam berakhir agar pesanan tidak otomatis dibatalkan.",
  },
  menunggu_konfirmasi: {
    label: "Belum Bayar (Batas 24 Jam)",
    shortLabel: "Belum Bayar",
    tone: "amber",
    buyerTitle: "Menunggu Pembayaran QRIS",
    buyerNotice:
      "Segera scan QRIS TOKO ANDREAS dan unggah bukti bayar sebelum batas waktu berakhir agar pesanan tidak otomatis dibatalkan.",
  },
  verifikasi_bayar: {
    label: "Menunggu Verifikasi Pembayaran",
    shortLabel: "Verifikasi Bayar",
    tone: "ink",
    buyerTitle: "Bukti Bayar Sedang Dicek Admin",
    buyerNotice:
      "Terima kasih, bukti pembayaran QRIS kamu sudah masuk. Admin sedang memverifikasi sebelum memulai pengemasan 4 lapis.",
  },
  dibayar: {
    label: "Sedang Dikemas (SOP 4 Lapis)",
    shortLabel: "Sedang Dikemas",
    tone: "forest-soft",
    buyerTitle: "Pesanan Sedang Dikemas 4 Lapis",
    buyerNotice:
      "Pembayaran sudah terverifikasi. Tim CimoFood sedang mengemas pesanan dengan SOP 4 lapis dan menyiapkan foto bukti packing.",
  },
  dikemas: {
    label: "Sedang Dikemas (SOP 4 Lapis)",
    shortLabel: "Sedang Dikemas",
    tone: "forest-soft",
    buyerTitle: "Pesanan Sedang Dikemas 4 Lapis",
    buyerNotice:
      "Pesanan kamu sedang diproses dan dikemas 4 lapis. Foto bukti packing akan diunggah admin tepat sebelum diserahkan ke kurir.",
  },
  dikirim: {
    label: "Sedang Dikirim",
    shortLabel: "Dikirim",
    tone: "green",
    buyerTitle: "Pesanan Sedang Dalam Pengiriman",
    buyerNotice:
      "Paket sudah dikemas 4 lapis dengan foto bukti packing dan sedang diantar ke alamatmu. Klik Pesanan Diterima saat paket tiba utuh.",
  },
  selesai: {
    label: "Pesanan Selesai",
    shortLabel: "Selesai",
    tone: "green",
    buyerTitle: "Pesanan Telah Selesai",
    buyerNotice:
      "Pesanan sudah diterima dengan baik. Terima kasih telah berbelanja langsung dari rumah produksi Cimoring.",
  },
  dibatalkan: {
    label: "Pesanan Dibatalkan",
    shortLabel: "Dibatalkan",
    tone: "red",
    buyerTitle: "Pesanan Dibatalkan",
    buyerNotice:
      "Pesanan ini dibatalkan dan stok produk telah dikembalikan secara otomatis.",
  },
};

export const ORDER_FLOW_STEPS = [
  "menunggu_pembayaran",
  "verifikasi_bayar",
  "dikemas",
  "dikirim",
  "selesai",
];

export const ADMIN_ORDER_STATUS_OPTIONS = [
  "menunggu_pembayaran",
  "verifikasi_bayar",
  "dikemas",
  "dikirim",
  "selesai",
  "dibatalkan",
];

export function isUnpaidOrderStatus(status) {
  return status === "menunggu_pembayaran" || status === "menunggu_konfirmasi";
}

// Maps all order statuses (including legacy rows) to the 5 Shopee-style progress stages.
export function getOrderFlowStepIndex(status) {
  if (status === "menunggu_pembayaran" || status === "menunggu_konfirmasi") {
    return 0;
  }
  if (status === "verifikasi_bayar") return 1;
  if (status === "dibayar" || status === "dikemas") return 2;
  if (status === "dikirim") return 3;
  if (status === "selesai") return 4;
  return -1;
}

export const PACKING_LAYERS = [
  {
    step: "01",
    title: "Segel Rapat Mesin Sealer",
    detail:
      "Kantong plastik disegel ulang dengan mesin pemanas snack agar keripik tetap renyah selama perjalanan luar kota.",
  },
  {
    step: "02",
    title: "Apit Kardus Kanan dan Kiri",
    detail:
      "Dua lembar kardus kaku menahan sisi kemasan. Untuk varian original yang plastiknya lebih tipis karena tanpa bumbu, tekanan dibuat lebih ringan agar tidak terbuka.",
  },
  {
    step: "03",
    title: "Lapisan Kardus Melingkar",
    detail:
      "Bagian dalam paket dilapisi kardus memutar untuk meredam benturan saat paket ditumpuk di gudang ekspedisi.",
  },
  {
    step: "04",
    title: "Bubble Wrap dan Foto Bukti",
    detail:
      "Pembungkus luar memakai bubble wrap dan difoto sebelum diserahkan ke kurir. Biaya packing Rp2.000 per pesanan ditampilkan apa adanya di checkout.",
  },
];

export const INITIAL_SITE_SETTINGS = {
  id: 1,
  admin_whatsapp: "",
  bank_info:
    "QRIS Resmi TOKO ANDREAS (NMID: ID1026492784321)\nScan QRIS di bawah lalu unggah bukti bayar langsung di website.",
  qris_image_url: DEFAULT_QRIS_IMAGE_URL,
  packing_fee: 2000,
  pirt_number: "Terdaftar Dinas Kesehatan",
  halal_number: "Tersertifikasi Halal",
};

export const INITIAL_PRODUCTS = [
  {
    id: "prod-pedas",
    slug: "pedas",
    name: "Cimoring Pedas",
    category: "varian",
    description: "Keripik aci renyah dengan baluran bumbu cabai pedas gurih.",
    image_url: "/images/cimoring-pedas.jpg",
    is_active: true,
    sort_order: 1,
    variants: [
      { id: "var-pedas-200", product_id: "prod-pedas", size_label: "200 g", weight_grams: 200, base_price: 10000, sell_price: 12500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-pedas-250", product_id: "prod-pedas", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-pedas-500", product_id: "prod-pedas", size_label: "500 g", weight_grams: 500, base_price: 20000, sell_price: 24000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-pedas-2000", product_id: "prod-pedas", size_label: "Bal 2 kg", weight_grams: 2000, base_price: 45000, sell_price: 49500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
  {
    id: "prod-balado",
    slug: "balado",
    name: "Cimoring Balado",
    category: "varian",
    description: "Bumbu balado manis pedas yang akrab untuk camilan harian atau oleh-oleh.",
    image_url: "/images/cimoring-balado.jpg",
    is_active: true,
    sort_order: 2,
    variants: [
      { id: "var-balado-200", product_id: "prod-balado", size_label: "200 g", weight_grams: 200, base_price: 10000, sell_price: 12500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-balado-250", product_id: "prod-balado", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-balado-500", product_id: "prod-balado", size_label: "500 g", weight_grams: 500, base_price: 20000, sell_price: 24000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-balado-2000", product_id: "prod-balado", size_label: "Bal 2 kg", weight_grams: 2000, base_price: 45000, sell_price: 49500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
  {
    id: "prod-original",
    slug: "original",
    name: "Cimoring Original",
    category: "varian",
    description: "Gurih murni tanpa bumbu tabur. Dikemas dengan tekanan kardus lebih ringan agar kantong tetap rapat.",
    image_url: "/images/cimoring-original.jpg",
    is_active: true,
    sort_order: 3,
    variants: [
      { id: "var-orig-200", product_id: "prod-original", size_label: "200 g", weight_grams: 200, base_price: 10000, sell_price: 12500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-orig-250", product_id: "prod-original", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-orig-500", product_id: "prod-original", size_label: "500 g", weight_grams: 500, base_price: 20000, sell_price: 24000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-orig-2000", product_id: "prod-original", size_label: "Bal 2 kg", weight_grams: 2000, base_price: 45000, sell_price: 49500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
  {
    id: "prod-barbecue",
    slug: "barbecue",
    name: "Cimoring Barbecue",
    category: "varian",
    description: "Rasa panggang manis gurih dengan aroma smokey ringan untuk semua usia.",
    image_url: "/images/cimoring-barbecue.jpg",
    is_active: true,
    sort_order: 4,
    variants: [
      { id: "var-bbq-200", product_id: "prod-barbecue", size_label: "200 g", weight_grams: 200, base_price: 10000, sell_price: 12500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-bbq-250", product_id: "prod-barbecue", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-bbq-500", product_id: "prod-barbecue", size_label: "500 g", weight_grams: 500, base_price: 20000, sell_price: 24000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-bbq-2000", product_id: "prod-barbecue", size_label: "Bal 2 kg", weight_grams: 2000, base_price: 45000, sell_price: 49500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
  {
    id: "prod-balado-asin",
    slug: "balado-asin",
    name: "Cimoring Balado Asin",
    category: "varian",
    description: "Kombinasi balado ringan dan rasa asin gurih yang seimbang.",
    image_url: "/images/cimoring-balado-asin.jpg",
    is_active: true,
    sort_order: 5,
    variants: [
      { id: "var-ba-200", product_id: "prod-balado-asin", size_label: "200 g", weight_grams: 200, base_price: 10000, sell_price: 12500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-ba-250", product_id: "prod-balado-asin", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-ba-500", product_id: "prod-balado-asin", size_label: "500 g", weight_grams: 500, base_price: 20000, sell_price: 24000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
      { id: "var-ba-2000", product_id: "prod-balado-asin", size_label: "Bal 2 kg", weight_grams: 2000, base_price: 45000, sell_price: 49500, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
  {
    id: "prod-varian-6",
    slug: "varian-6-pending",
    name: "[Varian ke-6: Konfirmasi Mitra]",
    category: "varian",
    description: "Slot varian rasa ke-6 menunggu konfirmasi nama rasa dan harga dasar resmi dari UMKM Cimoring.",
    image_url: "/placeholders/product-placeholder.svg",
    is_active: false,
    sort_order: 6,
    variants: [
      { id: "var-6-250", product_id: "prod-varian-6", size_label: "250 g", weight_grams: 250, base_price: 15000, sell_price: 18000, shopee_price: null, is_available: false, stock_qty: 0, stock_note: "Menunggu konfirmasi mitra" },
    ],
  },
  {
    id: "prod-hampers",
    slug: "hampers-lebaran",
    name: "Paket Hampers Cimoring",
    category: "hampers",
    description: "Paket bundling isi pilihan varian dalam kemasan hadiah rapi dan kartu ucapan untuk oleh-oleh atau Lebaran.",
    image_url: "/images/cimoring-hampers.jpg",
    is_active: true,
    sort_order: 7,
    variants: [
      { id: "var-hampers-3", product_id: "prod-hampers", size_label: "Bundling 3 Rasa", weight_grams: 750, base_price: 60000, sell_price: 78000, shopee_price: null, is_available: true, stock_qty: 20, stock_note: "" },
    ],
  },
];
