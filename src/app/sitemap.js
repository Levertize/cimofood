import { getSiteUrl } from "@/lib/supabase/config";

export default function sitemap() {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();
  return [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/katalog`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];
}
