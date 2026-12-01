import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { getSiteUrl } from "@/lib/supabase/config";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

const siteUrl = getSiteUrl();

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "CimoFood | Reseller Resmi UMKM Cimoring",
  description:
    "Camilan keripik Cimoring asli berizin PIRT dan Halal sejak 2017. Pesan langsung dari produsen dengan kemasan aman 4 lapis dan harga transparan.",
  openGraph: {
    title: "CimoFood | Keripik Cimoring Asli PIRT & Halal",
    description:
      "Pesan keripik Cimoring renyah langsung dari mitra produsen sejak 2017. Tersedia kemasan 200 g hingga bal 2 kg dengan pengemasan aman 4 lapis.",
    url: "/",
    siteName: "CimoFood",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "/images/og-cimofood.jpg",
        width: 1200,
        height: 630,
        alt: "CimoFood - Reseller Resmi UMKM Cimoring",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CimoFood | Keripik Cimoring Asli PIRT & Halal",
    description:
      "Camilan keripik Cimoring asli sejak 2017 dengan pengemasan aman 4 lapis.",
    images: ["/images/og-cimofood.jpg"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fraunces.variable} ${jakarta.variable} antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-canvas text-ink font-sans">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("cimofood_theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
          }}
        />
        <a href="#main-content" className="skip-link">
          Langsung ke konten utama
        </a>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
