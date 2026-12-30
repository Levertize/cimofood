import { Plus_Jakarta_Sans, Unbounded } from "next/font/google";
import "lenis/dist/lenis.css";
import "./showcase.css";
import SmoothScroll from "@/components/SmoothScroll";
import AppToaster from "@/components/AppToaster";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata = {
  title: "CimoFood — Keripik Cimoring Purwokerto, Pesta Rasa Sejak 2017",
  description:
    "Product showcase resmi CimoFood untuk Keripik Cimoring UMKM Purwokerto sejak 2017. Halal & berizin PIRT Dinkes. 6 varian rasa, 3 ukuran kemasan, pre-order & tanya stok langsung lewat WhatsApp.",
  keywords: [
    "CimoFood",
    "Keripik Cimoring",
    "UMKM Purwokerto",
    "Camilan Purwokerto",
    "Keripik Halal PIRT",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${unbounded.variable} ${plusJakartaSans.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased selection:bg-[#ffe14d] selection:text-[#1c1710]">
        <SmoothScroll />
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
