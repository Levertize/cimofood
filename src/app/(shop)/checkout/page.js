import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CheckoutView } from "@/components/CheckoutView";
import { getSiteSettings } from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout | CimoFood",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutPage() {
  const { settings } = await getSiteSettings();
  const packingFee = Number(settings?.packing_fee ?? 2000);

  return (
    <>
      <SiteHeader packingFee={packingFee} />
      <main id="main-content" className="flex-1">
        <CheckoutView packingFee={packingFee} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
