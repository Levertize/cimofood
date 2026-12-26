import Link from "next/link";

export function SiteFooter({ settings }) {
  const pirt =
    settings?.pirt_number && !settings.pirt_number.startsWith("[")
      ? settings.pirt_number
      : "Terdaftar Dinas Kesehatan";
  const halal =
    settings?.halal_number && !settings.halal_number.startsWith("[")
      ? settings.halal_number
      : "Tersertifikasi Halal";

  return (
    <footer className="mt-auto border-t border-subtle bg-sand pt-14 pb-16 sm:pb-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <p className="font-display text-2xl font-bold tracking-tight text-ink">
              CimoFood
            </p>
            <p className="max-w-prose text-sm leading-relaxed text-muted">
              Etalase dan pemesanan digital resmi keripik aci UMKM Cimoring
              sejak 2017 di Purwokerto, bersertifikat Halal dan izin PIRT
              Dinkes, dikelola Kelompok 2 Teknik Informatika UMP.
            </p>
            <p className="text-xs leading-relaxed text-muted">
              Izin Edar PIRT: {pirt} | Sertifikat Halal: {halal}
            </p>
          </div>

          <div className="space-y-2.5 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink">
              Halaman
            </p>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-10 items-center text-muted hover:text-ink underline-offset-4 hover:underline transition-colors"
                >
                  Beranda
                </Link>
              </li>
              <li>
                <Link
                  href="/katalog"
                  className="inline-flex min-h-10 items-center text-muted hover:text-ink underline-offset-4 hover:underline transition-colors"
                >
                  Katalog Varian
                </Link>
              </li>
              <li>
                <Link
                  href="/cek-pesanan"
                  className="inline-flex min-h-10 items-center text-muted hover:text-ink underline-offset-4 hover:underline transition-colors"
                >
                  Cek Pesanan &amp; QRIS
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="inline-flex min-h-10 items-center text-muted hover:text-ink underline-offset-4 hover:underline transition-colors"
                >
                  Dasbor Pengelola
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink">
              Layanan &amp; Pengiriman
            </p>
            <ul className="space-y-2 text-sm text-muted">
              <li>COD Purwokerto &amp; Sekitarnya</li>
              <li>Luar Kota via Shopee</li>
              <li>QRIS TOKO ANDREAS &amp; COD Tunai</li>
              <li className="tabular-nums">Senin - Sabtu 08.00 - 20.00 WIB</li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
