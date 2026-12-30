import { BRAND, FLAVORS, PACK_SIZES } from "@/data/cimoring";

export function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildWhatsAppDraft({
  selectedFlavorIds = ["original"],
  sizeId = "200g",
  quantity = 1,
  customerName = "",
  codNote = "",
}) {
  const chosenFlavors = FLAVORS.filter((flavor) =>
    selectedFlavorIds.includes(flavor.id)
  );
  const flavorText =
    chosenFlavors.length > 0
      ? chosenFlavors.map((f) => f.name).join(", ")
      : "Original";

  const pack = PACK_SIZES.find((item) => item.id === sizeId) ?? PACK_SIZES[1];
  const safeQty = Math.max(1, Number(quantity) || 1);
  const estimatedTotal = pack.price * safeQty;

  const lines = [
    "Halo Admin CimoFood!",
    "Saya mau tanya dulu, apakah stok Keripik Cimoring berikut masih tersedia?",
    "",
    "*Draft Pre-Order CimoFood:*",
    `- Varian Rasa: ${flavorText}`,
    `- Ukuran Kemasan: ${pack.weight} (${formatRupiah(pack.price)} / bungkus)`,
    `- Jumlah: ${safeQty} bungkus (estimasi ${formatRupiah(estimatedTotal)})`,
  ];

  if (customerName.trim()) {
    lines.push(`- Nama Pemesan: ${customerName.trim()}`);
  }

  if (codNote.trim()) {
    lines.push(`- Rencana Lokasi COD: ${codNote.trim()}`);
  } else {
    lines.push("- Metode: Pre-Order & COD area Purwokerto");
  }

  lines.push(
    "",
    "Kalau stoknya ada, boleh dibantu info jadwal pengambilannya ya. Terima kasih!"
  );

  return lines.join("\n");
}

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(
    message
  )}`;
}
