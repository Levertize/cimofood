import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LandingExperience } from "@/components/LandingExperience";
import { getCatalogData, getSiteSettings } from "@/lib/store-repo";

export const revalidate = 60;

export default async function HomePage() {
  const [{ products }, { settings }] = await Promise.all([
    getCatalogData(),
    getSiteSettings(),
  ]);
  const packingFee = Number(settings?.packing_fee ?? 2000);

  return (
    <>
      <SiteHeader packingFee={packingFee} />
      <main id="main-content" className="flex-1">
        <LandingExperience products={products} settings={settings} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
