import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackOrderView } from "@/components/TrackOrderView";
import { isUnpaidOrderStatus } from "@/lib/constants";
import {
  getAuthenticatedUser,
  getSiteSettings,
  listUserOrders,
  trackOrder,
} from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pesanan Saya & Cek QRIS | CimoFood",
};

function pickPriorityOrder(orders = []) {
  if (!orders.length) return null;
  return (
    orders.find(
      (item) =>
        isUnpaidOrderStatus(item.status) && item.payment_method !== "cod_tunai"
    ) ||
    orders.find((item) => item.status === "dikirim") ||
    orders.find((item) => item.status === "dikemas") ||
    orders.find((item) => item.status === "verifikasi_bayar") ||
    orders.find((item) => !["selesai", "dibatalkan"].includes(item.status)) ||
    orders[0]
  );
}

export default async function CekPesananPage({ searchParams }) {
  const sp = await searchParams;
  const code = sp?.code ? String(sp.code) : "";
  const wa = sp?.wa ? String(sp.wa) : "";

  const [user, { settings }] = await Promise.all([
    getAuthenticatedUser(),
    getSiteSettings(),
  ]);

  let accountOrders = [];
  if (user?.id) {
    try {
      const res = await listUserOrders(user.id);
      accountOrders = res.orders || [];
    } catch {
      accountOrders = [];
    }
  }

  const paymentInfo = {
    bank_info: settings.bank_info,
    qris_image_url: settings.qris_image_url,
    admin_whatsapp: settings.admin_whatsapp,
  };

  let initialResult = null;
  let initialError = "";
  let initialCode = code;
  let initialWa = wa;

  if (code && (wa || user?.id)) {
    try {
      const data = await trackOrder(code, wa, { userId: user?.id || null });
      initialResult = {
        order: data.order,
        paymentInfo: {
          bank_info: data.settings.bank_info,
          qris_image_url: data.settings.qris_image_url,
          admin_whatsapp: data.settings.admin_whatsapp,
        },
      };
      initialCode = data.order.order_code;
      initialWa = data.order.customer_whatsapp;
    } catch (err) {
      initialError = err.message;
    }
  } else if (user?.id && accountOrders.length > 0) {
    const priority = pickPriorityOrder(accountOrders);
    if (priority) {
      initialResult = { order: priority, paymentInfo };
      initialCode = priority.order_code;
      initialWa = priority.customer_whatsapp;
    }
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <TrackOrderView
          key={`${user?.id || "guest"}|${initialCode}|${initialWa}`}
          initialUser={user}
          initialAccountOrders={accountOrders}
          initialPaymentInfo={paymentInfo}
          initialCode={initialCode}
          initialWa={initialWa}
          initialResult={initialResult}
          initialError={initialError}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
