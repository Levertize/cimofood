import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CatalogView } from "@/components/CatalogView";
import { getCatalogData, getSiteSettings } from "@/lib/store-repo";

export const revalidate = 60;

export const metadata = {
  title: "Katalog Produk | CimoFood",
  description:
    "Daftar varian rasa Cimoring (Pedas, Balado, Original, Barbecue, Balado Asin) ukuran 200 g hingga bal 2 kg serta paket hampers oleh-oleh.",
};

export default async function KatalogPage() {
  const [{ products }, { settings }] = await Promise.all([
    getCatalogData(),
    getSiteSettings(),
  ]);
  const packingFee = Number(settings?.packing_fee ?? 2000);

  return (
    <>
      <SiteHeader packingFee={packingFee} />
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted">
              Memuat katalog produk Cimoring...
            </div>
          }
        >
          <CatalogView products={products} packingFee={packingFee} />
        </Suspense>
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
