import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AccountView } from "@/components/AccountView";
import {
  getAuthenticatedUser,
  getSiteSettings,
  listUserOrders,
} from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Akun Saya | CimoFood",
};

export default async function AkunPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk?next=/akun");
  }

  const [{ orders }, { settings }] = await Promise.all([
    listUserOrders(user.id),
    getSiteSettings(),
  ]);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <AccountView initialUser={user} initialOrders={orders} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
