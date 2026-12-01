import { formatRupiah } from "./pricing.js";
import {
  cleanEnvValue,
  getSiteUrl,
  isRealEnvValue,
} from "./supabase/config.js";

export function getTelegramConfig() {
  const botToken = cleanEnvValue(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = cleanEnvValue(process.env.TELEGRAM_CHAT_ID);
  return {
    botToken,
    chatId,
    configured: isRealEnvValue(botToken) && isRealEnvValue(chatId),
  };
}

export function isTelegramConfigured() {
  return getTelegramConfig().configured;
}

export async function notifyAdminTelegram(text) {
  const { botToken, chatId, configured } = getTelegramConfig();
  if (!configured || !text) {
    return { sent: false };
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(4500),
      }
    );
    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}

export async function notifyNewOrderTelegram(order) {
  if (!isTelegramConfigured() || !order) return;
  const itemSummary = (order.items || [])
    .map((it) => `- ${it.product_name} (${it.size_label}) x${it.quantity}`)
    .join("\n");
  const adminUrl = `${getSiteUrl()}/admin`;

  const message = [
    `[CimoFood] Pesanan Baru Masuk`,
    `Kode: ${order.order_code}`,
    `Pembeli: ${order.customer_name} (${order.customer_whatsapp})`,
    `Kurir: ${order.courier}`,
    `Alamat: ${order.shipping_address}`,
    itemSummary ? `\nItem:\n${itemSummary}` : null,
    `\nSubtotal + Packing: ${formatRupiah(order.total_amount)} (belum ongkir)`,
    `Buka Dasbor: ${adminUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  await notifyAdminTelegram(message);
}

export async function notifyPaymentProofTelegram(order) {
  if (!isTelegramConfigured() || !order) return;
  const adminUrl = `${getSiteUrl()}/admin`;
  const message = [
    `[CimoFood] Bukti Pembayaran Diunggah`,
    `Kode: ${order.order_code}`,
    `Pembeli: ${order.customer_name} (${order.customer_whatsapp})`,
    `Tagihan: ${formatRupiah(order.total_amount)}`,
    `Status: Menunggu verifikasi bukti bayar di ${adminUrl}`,
  ].join("\n");

  await notifyAdminTelegram(message);
}

export async function notifyMidtransPaidTelegram(order) {
  if (!isTelegramConfigured() || !order) return;
  const adminUrl = `${getSiteUrl()}/admin`;
  const message = [
    `[CimoFood] Pembayaran Midtrans Lunas`,
    `Kode: ${order.order_code}`,
    `Pembeli: ${order.customer_name} (${order.customer_whatsapp})`,
    `Metode: ${order.payment_method || "Midtrans"}`,
    `Total Lunas: ${formatRupiah(order.total_amount)} (Potongan MDR est. ${formatRupiah(
      order.payment_fee || 0
    )})`,
    `Status otomatis berpindah ke Sedang Dikemas. Cek: ${adminUrl}`,
  ].join("\n");

  await notifyAdminTelegram(message);
}
