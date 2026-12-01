import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import {
  getAuthenticatedAdmin,
  isPreviewAuthAllowed,
  isSupabaseConfigured,
} from "@/lib/store-repo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Login Admin | CimoFood",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  const session = await getAuthenticatedAdmin();
  if (session) {
    redirect("/admin");
  }

  const supabaseConfigured = isSupabaseConfigured();
  const isPreviewMode = !supabaseConfigured && isPreviewAuthAllowed();
  const isMisconfiguredProd = !supabaseConfigured && !isPreviewAuthAllowed();

  return (
    <main id="main-content" className="flex-1 bg-canvas">
      <AdminLoginForm
        isPreviewMode={isPreviewMode}
        isMisconfiguredProd={isMisconfiguredProd}
      />
    </main>
  );
}
