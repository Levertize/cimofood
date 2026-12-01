import { getSiteUrl } from "@/lib/supabase/config";

export default function robots() {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/katalog"],
        disallow: ["/admin", "/admin/", "/cek-pesanan", "/checkout", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
