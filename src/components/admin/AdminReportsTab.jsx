"use client";

import { DEFAULT_QRIS_IMAGE_URL } from "@/lib/constants";
import { formatRupiah } from "@/lib/pricing";
import { SlidingRupiah } from "../motion/MotionPrimitives";

const REPORT_RANGES = [
  { id: "hari", label: "24 Jam" },
  { id: "minggu", label: "7 Hari" },
  { id: "bulan", label: "30 Hari" },
  { id: "semua", label: "Semua" },
];

function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (!num) return "0 KB";
  if (num < 1024 * 1024) {
    return `${Math.max(1, Math.round(num / 1024))} KB`;
  }
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusRow({ label, value, isReady, fullWidth = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-b border-subtle py-3 ${
        fullWidth ? "sm:col-span-2" : ""
      }`}
    >
      <dt className="flex items-center gap-2 text-xs text-muted">
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${
            isReady ? "bg-[var(--tint-forest-ink)]" : "bg-[var(--brand-amber-ink)]"
          }`}
        />
        <span>{label}</span>
      </dt>
      <dd
        className={`text-right text-xs font-semibold ${
          isReady ? "text-forest" : "text-amber-ink"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

export function AdminReportsTab({
  summary,
  reportRange,
  onSelectReportRange,
  onDownloadCsv,
  settings,
  setSettings,
  savingSettings,
  onSaveSettings,
  hasCustomQris,
  qrisFile,
  setQrisFile,
  qrisInputRef,
  uploadingQris,
  onUploadQris,
  onRemoveQris,
  backendStatus,
}) {
  const grossRevenue = Number(summary?.grossRevenue || 0);
  const totalUjrahGross = Number(summary?.totalUjrahGross || 0);
  const totalBaseDue = Number(summary?.totalBaseDueToCimoring || 0);
  const totalPackingCollected = Number(summary?.totalPackingCollected || 0);
  const infakEstimate = Math.round(totalUjrahGross * 0.025);

  const pendingOrdersCount = Number(summary?.pendingOrdersCount || 0);
  const processingOrdersCount = Number(summary?.processingOrdersCount || 0);
  const completedOrdersCount = Number(summary?.completedOrdersCount || 0);
  const canceledOrdersCount = Number(summary?.canceledOrdersCount || 0);

  const qrisImageUrl = settings?.qris_image_url || DEFAULT_QRIS_IMAGE_URL;
  const missingBucketsText = (backendStatus?.missingBuckets || []).join(", ");

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <section
          aria-labelledby="reports-heading"
          className="space-y-6 rounded-2xl border border-subtle bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1
              id="reports-heading"
              className="font-display text-2xl font-semibold tracking-tight text-ink"
            >
              Rekap Penjualan &amp; Keuangan
            </h1>
            <div
              role="group"
              aria-label="Rentang waktu laporan"
              className="inline-flex w-full items-center rounded-full border border-subtle bg-canvas p-1 sm:w-auto"
            >
              {REPORT_RANGES.map((range) => {
                const isActive = reportRange === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectReportRange(range.id)}
                    className={`min-h-9 flex-1 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold transition-colors sm:flex-initial sm:px-3.5 ${
                      isActive
                        ? "bg-ink text-canvas"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-subtle bg-canvas p-5">
              <p className="text-xs font-medium text-muted">
                Total Nilai Masuk (Pesanan Selesai)
              </p>
              <div className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[30px]">
                <SlidingRupiah amount={grossRevenue} />
              </div>
              <p className="text-xs text-muted tabular-nums">
                {completedOrdersCount} pesanan selesai
              </p>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-subtle bg-sand p-5">
              <p className="text-xs font-medium text-muted">
                Total Ujrah Kotor Kelompok
              </p>
              <div className="font-display text-2xl font-semibold tracking-tight text-chili-hover sm:text-[30px]">
                <SlidingRupiah amount={totalUjrahGross} />
              </div>
              <p className="text-xs text-muted tabular-nums">
                Estimasi sisihan infak 2,5%: {formatRupiah(infakEstimate)}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-subtle border-y border-subtle text-sm">
            <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-muted">Setoran Harga Dasar ke Cimoring</dt>
              <dd className="font-semibold text-forest tabular-nums sm:text-right">
                {formatRupiah(totalBaseDue)}
              </dd>
            </div>

            <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-muted">Dana Packing Aman 4 Lapis Terkumpul</dt>
              <dd className="font-semibold text-ink tabular-nums sm:text-right">
                {formatRupiah(totalPackingCollected)}
              </dd>
            </div>

            <div className="flex flex-col gap-0.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-muted">Estimasi Sisihan Infak (2,5% Ujrah)</dt>
              <dd className="font-semibold text-ink tabular-nums sm:text-right">
                {formatRupiah(infakEstimate)}
              </dd>
            </div>

            <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <dt className="text-muted">Ringkasan Status Pesanan</dt>
              <dd className="text-xs font-medium text-muted tabular-nums sm:text-right">
                Pending {pendingOrdersCount} · Diproses {processingOrdersCount} ·
                Selesai {completedOrdersCount} · Batal {canceledOrdersCount}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted">
              Unduh file CSV untuk cadangan laporan bulanan di Excel dan Google
              Drive Cimoring.
            </p>
            <button
              type="button"
              onClick={onDownloadCsv}
              className="min-h-11 inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white transition-opacity hover:opacity-92 active:scale-[0.98]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 2.5v7.5" />
                <path d="M4.75 7.25 8 10.5l3.25-3.25" />
                <path d="M2.5 12.25v.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-.5" />
              </svg>
              <span>Export Laporan CSV</span>
            </button>
          </div>
        </section>

        {backendStatus && (
          <section
            aria-labelledby="backend-status-heading"
            className="space-y-4 rounded-2xl border border-subtle bg-surface p-5 sm:p-6"
          >
            <h2
              id="backend-status-heading"
              className="font-display text-lg font-semibold text-ink"
            >
              Status Integrasi Backend
            </h2>

            <dl className="grid border-t border-subtle sm:grid-cols-2 sm:gap-x-8">
              <StatusRow
                label="Koneksi Supabase"
                value={
                  backendStatus.supabaseConfigured
                    ? "Tersambung"
                    : "Mode Preview Lokal"
                }
                isReady={Boolean(backendStatus.supabaseConfigured)}
              />
              <StatusRow
                label="Tabel Database"
                value={
                  backendStatus.tablesReady ? "Siap" : "Menunggu SQL Run"
                }
                isReady={Boolean(backendStatus.tablesReady)}
              />
              <StatusRow
                label="Storage Buckets"
                value={
                  backendStatus.bucketsReady
                    ? "Aktif (2 Bucket)"
                    : `Belum (${missingBucketsText || "menunggu"})`
                }
                isReady={Boolean(backendStatus.bucketsReady)}
              />
              <StatusRow
                label="Whitelist ADMIN_EMAILS"
                value={
                  backendStatus.adminWhitelistConfigured
                    ? `Aktif (${backendStatus.adminEmailCount ?? 0} email)`
                    : "Belum diisi"
                }
                isReady={Boolean(backendStatus.adminWhitelistConfigured)}
              />
              <StatusRow
                label="Metode Pembayaran"
                value="Web Checkout & QRIS TOKO ANDREAS"
                isReady
                fullWidth
              />
            </dl>

            {backendStatus.error && (
              <p
                role="alert"
                className="rounded-xl border border-subtle bg-canvas px-3.5 py-2.5 text-xs text-chili-hover"
              >
                Info DB: {backendStatus.error}
              </p>
            )}
          </section>
        )}
      </div>

      <div className="space-y-6 lg:col-span-5">
        <section
          aria-labelledby="store-settings-heading"
          className="rounded-2xl border border-subtle bg-surface p-5 sm:p-6"
        >
          <h2
            id="store-settings-heading"
            className="font-display text-xl font-semibold text-ink"
          >
            Pengaturan Data Mitra &amp; Toko
          </h2>
          <p className="mt-1 text-xs text-muted">
            Informasi ini ditampilkan pada checkout, detail pembayaran, dan
            footer toko.
          </p>

          <form onSubmit={onSaveSettings} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="set-wa"
                className="block text-xs font-semibold text-ink"
              >
                Nomor WhatsApp Admin
              </label>
              <input
                id="set-wa"
                type="tel"
                value={settings?.admin_whatsapp || ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    admin_whatsapp: e.target.value,
                  }))
                }
                placeholder="0812xxxxxxxx"
                className="mt-1.5 min-h-11 w-full rounded-md border border-subtle bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-ink tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="set-bank"
                className="block text-xs font-semibold text-ink"
              >
                Info Rekening Bank / QRIS
              </label>
              <textarea
                id="set-bank"
                rows={3}
                value={settings?.bank_info || ""}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, bank_info: e.target.value }))
                }
                className="mt-1.5 w-full rounded-md border border-subtle bg-canvas p-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-ink"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="set-pirt"
                  className="block text-xs font-semibold text-ink"
                >
                  Nomor PIRT
                </label>
                <input
                  id="set-pirt"
                  type="text"
                  value={settings?.pirt_number || ""}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      pirt_number: e.target.value,
                    }))
                  }
                  className="mt-1.5 min-h-11 w-full rounded-md border border-subtle bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="set-halal"
                  className="block text-xs font-semibold text-ink"
                >
                  Nomor Sertifikat Halal
                </label>
                <input
                  id="set-halal"
                  type="text"
                  value={settings?.halal_number || ""}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      halal_number: e.target.value,
                    }))
                  }
                  className="mt-1.5 min-h-11 w-full rounded-md border border-subtle bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="set-packing"
                className="block text-xs font-semibold text-ink"
              >
                Biaya Packing Aman (Rp)
              </label>
              <input
                id="set-packing"
                type="number"
                min="0"
                value={settings?.packing_fee ?? 2000}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    packing_fee: Number(e.target.value),
                  }))
                }
                className="mt-1.5 min-h-11 w-full rounded-md border border-subtle bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors focus:border-ink tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white transition-colors hover:bg-chili-hover active:scale-[0.98] disabled:opacity-60"
            >
              {savingSettings ? "Menyimpan..." : "Simpan Pengaturan Toko"}
            </button>
          </form>
        </section>

        <section
          aria-labelledby="qris-settings-heading"
          className="space-y-4 rounded-2xl border border-subtle bg-surface p-5 sm:p-6"
        >
          <h2
            id="qris-settings-heading"
            className="font-display text-lg font-semibold text-ink"
          >
            Gambar QRIS Resmi CimoFood
          </h2>

          <div className="flex items-start gap-4 rounded-xl border border-subtle bg-canvas p-3.5">
            <div className="shrink-0 rounded-xl border border-subtle bg-white p-2">
              <img
                src={qrisImageUrl}
                alt="QRIS Resmi TOKO ANDREAS CimoFood"
                width="88"
                height="112"
                className="h-28 w-[88px] object-contain"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--tint-forest-ink)]"
                />
                <span>
                  {hasCustomQris ? "QRIS Kustom Aktif" : "QRIS Default Aktif"}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {hasCustomQris
                  ? "QRIS kustom tampil di halaman pembayaran pembeli."
                  : "QRIS Default (TOKO ANDREAS) tampil di halaman pembayaran pembeli."}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                <a
                  href={qrisImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-forest underline-offset-4 hover:underline"
                >
                  Lihat Penuh
                </a>
                {hasCustomQris && (
                  <button
                    type="button"
                    onClick={onRemoveQris}
                    disabled={uploadingQris}
                    className="text-xs font-semibold text-chili-hover underline-offset-4 hover:underline disabled:opacity-60"
                  >
                    Kembalikan ke QRIS Default
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label
              htmlFor="upload-qris-input"
              className="group flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-control bg-canvas px-4 py-3.5 transition-colors hover:border-ink hover:bg-sand/60 focus-within:border-ink"
            >
              <input
                ref={qrisInputRef}
                id="upload-qris-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setQrisFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-subtle bg-surface text-muted transition-colors group-hover:text-ink"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M10 13.5V4.5" />
                  <path d="M6.5 8 10 4.5 13.5 8" />
                  <path d="M3.5 13.5v1.25A1.75 1.75 0 0 0 5.25 16.5h9.5a1.75 1.75 0 0 0 1.75-1.75V13.5" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                {qrisFile ? (
                  <>
                    <span className="block truncate text-xs font-semibold text-ink">
                      {qrisFile.name}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted tabular-nums">
                      {formatFileSize(qrisFile.size)} · Klik untuk memilih file
                      lain
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block text-xs font-semibold text-ink">
                      Pilih file gambar QRIS baru
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted">
                      Format JPG, PNG, atau WEBP
                    </span>
                  </>
                )}
              </span>
            </label>

            <button
              type="button"
              onClick={onUploadQris}
              disabled={uploadingQris || !qrisFile}
              className="min-h-11 w-full rounded-full border border-control bg-sand px-4 text-xs font-semibold text-ink transition-colors hover:border-ink hover:bg-canvas active:scale-[0.98] disabled:opacity-50"
            >
              {uploadingQris ? "Mengunggah QRIS..." : "Ganti Gambar QRIS Toko"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
