import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CheckoutView } from "@/components/CheckoutView";
import {
  getAuthenticatedUser,
  getCatalogData,
  getSiteSettings,
} from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout | CimoFood",
};

export default async function CheckoutPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/masuk?next=/checkout");
  }

  const [{ products }, { settings }] = await Promise.all([
    getCatalogData(),
    getSiteSettings(),
  ]);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <CheckoutView
          products={products}
          packingFee={Number(settings?.packing_fee ?? 2000)}
          initialUser={user}
        />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
