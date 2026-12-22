import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CustomerAuthForm } from "@/components/CustomerAuthForm";
import { sanitizeNextPath } from "@/lib/auth-redirect";
import { getAuthenticatedUser, getSiteSettings } from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Daftar Akun | CimoFood",
};

export default async function DaftarPage({ searchParams }) {
  const sp = await searchParams;
  const safeNext = sanitizeNextPath(sp?.next, "/");

  const [user, { settings }] = await Promise.all([
    getAuthenticatedUser(),
    getSiteSettings(),
  ]);

  if (user) {
    redirect(safeNext === "/" ? "/akun" : safeNext);
  }

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <CustomerAuthForm initialMode="register" nextPath={safeNext} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
