"use client";

import { useAutoAnimate } from "@formkit/auto-animate/react";
import {
  DEFAULT_PRODUCT_IMAGE_URL,
  LOW_STOCK_THRESHOLD,
} from "@/lib/constants";

const BASE_INPUT_CLASS =
  "min-h-10 rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none";

const DIRTY_INPUT_CLASS =
  "min-h-10 rounded-lg border border-subtle bg-surface px-2.5 text-sm text-ink transition-colors hover:border-control/70 focus:border-ink focus:outline-none";

export function AdminStockTab({
  products,
  filteredProducts,
  productCounts,
  productFilter,
  setProductFilter,
  productSearch,
  setProductSearch,
  variantDrafts,
  setVariantDrafts,
  savingVariantId,
  addingVariantForProductId,
  setAddingVariantForProductId,
  newVariantDraft,
  setNewVariantDraft,
  creatingVariant,
  onOpenCreateProductDrawer,
  onOpenEditProductDrawer,
  onToggleProductActive,
  onRequestDeleteProduct,
  onQuickStockChange,
  onSaveVariant,
  onRequestDeleteVariant,
  onOpenAddVariantForm,
  onCreateVariant,
}) {
  const [productsListRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });

  const activeVariants = products
    .filter((p) => p.is_active)
    .flatMap((p) => p.variants || []);
  const readyCount = activeVariants.filter(
    (v) => Number(v.stock_qty ?? 0) > LOW_STOCK_THRESHOLD
  ).length;
  const lowCount = activeVariants.filter((v) => {
    const q = Number(v.stock_qty ?? 0);
    return q > 0 && q <= LOW_STOCK_THRESHOLD;
  }).length;
  const emptyCount = activeVariants.filter(
    (v) => Number(v.stock_qty ?? 0) <= 0
  ).length;

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem]">
            Produk, Stok &amp; Harga
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Kelola varian Cimoring, ukuran kemasan, harga jual web, dan stok
            otomatis yang berhenti di angka 0.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateProductDrawer}
          className="min-h-11 inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-chili px-5 text-sm font-semibold text-white transition-colors hover:bg-chili-hover sm:self-end"
        >
          <span aria-hidden="true">+</span>
          <span>Tambah Produk</span>
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-subtle bg-surface px-4 py-3.5">
          <dt className="text-xs font-medium text-muted">Total Produk</dt>
          <dd className="mt-1 flex items-baseline gap-1.5 text-ink tabular-nums">
            <span className="text-xl font-bold">{productCounts.semua}</span>
            <span className="text-xs font-medium text-muted">produk</span>
          </dd>
          <p className="mt-0.5 text-[11px] text-muted tabular-nums">
            {productCounts.active} tampil, {productCounts.draft} draft
          </p>
        </div>

        <div className="rounded-xl border border-subtle bg-surface px-4 py-3.5">
          <dt className="text-xs font-medium text-muted">Stok Aman</dt>
          <dd className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-xl font-bold text-forest">{readyCount}</span>
            <span className="text-xs font-medium text-muted">ukuran</span>
          </dd>
          <p className="mt-0.5 text-[11px] text-muted">
            Stok di atas {LOW_STOCK_THRESHOLD}
          </p>
        </div>

        <div className="rounded-xl border border-subtle bg-surface px-4 py-3.5">
          <dt className="text-xs font-medium text-muted">
            Menipis (1-{LOW_STOCK_THRESHOLD})
          </dt>
          <dd className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-xl font-bold text-amber-ink">{lowCount}</span>
            <span className="text-xs font-medium text-muted">ukuran</span>
          </dd>
          <p className="mt-0.5 text-[11px] text-muted">Perlu segera restok</p>
        </div>

        <div className="rounded-xl border border-subtle bg-surface px-4 py-3.5">
          <dt className="text-xs font-medium text-muted">Habis (0)</dt>
          <dd className="mt-1 flex items-baseline gap-1.5 tabular-nums">
            <span className="text-xl font-bold text-chili-hover">
              {emptyCount}
            </span>
            <span className="text-xs font-medium text-muted">ukuran</span>
          </dd>
          <p className="mt-0.5 text-[11px] text-muted">Otomatis nonaktif</p>
        </div>
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "semua", label: "Semua", count: productCounts.semua },
            { id: "varian", label: "Varian Rasa", count: productCounts.varian },
            {
              id: "hampers",
              label: "Paket Hampers",
              count: productCounts.hampers,
            },
            { id: "draft", label: "Draft", count: productCounts.draft },
          ].map((f) => {
            const active = productFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setProductFilter(f.id)}
                className={`min-h-10 inline-flex items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-ink bg-ink text-canvas"
                    : "border-subtle bg-surface text-ink hover:border-control/70 hover:bg-sand"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? "text-canvas/80" : "text-muted"
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="admin-product-search" className="sr-only">
            Cari produk atau ukuran
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <path
              d="M9 15.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1.5 3.5 3.5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <input
            id="admin-product-search"
            type="text"
            inputMode="search"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Cari nama produk atau ukuran..."
            className="min-h-10 w-full rounded-full border border-subtle bg-surface pl-9 pr-9 text-sm text-ink placeholder:text-muted transition-colors hover:border-control/70 focus:border-ink focus:outline-none"
          />
          {productSearch.length > 0 && (
            <button
              type="button"
              onClick={() => setProductSearch("")}
              aria-label="Hapus pencarian produk"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-sm font-semibold text-muted transition-colors hover:bg-sand hover:text-ink"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-subtle bg-surface px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            {products.length === 0
              ? "Belum ada produk tersimpan."
              : "Tidak ada produk yang cocok dengan filter ini."}
          </p>
          <p className="mt-1 text-sm text-muted">
            {products.length === 0
              ? "Tambahkan varian Cimoring atau paket hampers pertama untuk mulai berjualan."
              : "Ubah kata kunci pencarian atau tampilkan semua kategori produk."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setProductFilter("semua");
                  setProductSearch("");
                }}
                className="min-h-11 rounded-full border border-subtle bg-canvas px-5 text-sm font-semibold text-ink transition-colors hover:border-control hover:bg-sand"
              >
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreateProductDrawer}
              className="min-h-11 rounded-full bg-chili px-5 text-sm font-semibold text-white transition-colors hover:bg-chili-hover"
            >
              + Tambah Produk
            </button>
          </div>
        </div>
      ) : (
        <div ref={productsListRef} className="space-y-4">
          {filteredProducts.map((product) => {
            const variants = product.variants || [];
            const totalProductStock = variants.reduce(
              (sum, v) => sum + Number(v.stock_qty ?? 0),
              0
            );
            const isAddingVariant = addingVariantForProductId === product.id;

            return (
              <article
                key={product.id}
                className="rounded-2xl border border-subtle bg-surface"
              >
                <div className="flex flex-col gap-4 border-b border-subtle p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="product-photo-frame h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-subtle bg-sand">
                      <img
                        src={product.image_url || DEFAULT_PRODUCT_IMAGE_URL}
                        alt={`Foto ${product.name}`}
                        width="64"
                        height="64"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        <h2 className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                          {product.name}
                        </h2>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            product.is_active
                              ? "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]"
                              : "border border-subtle bg-sand text-muted"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full ${
                              product.is_active
                                ? "bg-[var(--tint-forest-ink)]"
                                : "bg-muted"
                            }`}
                          />
                          {product.is_active ? "Tampil di Toko" : "Draft"}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                        <span>
                          {product.category === "hampers"
                            ? "Paket Hampers"
                            : "Varian Rasa"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium tabular-nums">
                          Total stok: {totalProductStock}
                        </span>
                      </div>

                      {product.description && (
                        <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-relaxed text-muted">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenEditProductDrawer(product)}
                      className="min-h-10 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={savingVariantId === product.id}
                      aria-label={
                        product.is_active
                          ? `Sembunyikan ${product.name} dari toko`
                          : `Tampilkan ${product.name} di toko`
                      }
                      onClick={() => onToggleProductActive(product)}
                      className="min-h-10 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand disabled:opacity-50"
                    >
                      {product.is_active ? "Sembunyikan" : "Tampilkan"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus produk ${product.name}`}
                      onClick={() => onRequestDeleteProduct(product)}
                      className="min-h-10 rounded-full px-3.5 text-xs font-semibold text-chili-hover transition-colors hover:bg-[var(--tint-chili-soft)]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead className="border-b border-subtle bg-canvas/55 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted">
                      <tr>
                        <th className="py-2.5 pl-4 pr-3 sm:pl-5">
                          Ukuran &amp; Status
                        </th>
                        <th className="py-2.5 px-2">Berat (g)</th>
                        <th className="py-2.5 px-2">Harga Dasar</th>
                        <th className="py-2.5 px-2">Harga Jual Web</th>
                        <th className="py-2.5 px-2">Harga Shopee</th>
                        <th className="py-2.5 px-2">Jumlah Stok</th>
                        <th className="py-2.5 pl-2 pr-4 text-right sm:pr-5">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-subtle">
                      {variants.map((v) => {
                        const draft = variantDrafts[v.id] || {};
                        const isDirty = Boolean(variantDrafts[v.id]);
                        const inputClass = isDirty
                          ? DIRTY_INPUT_CLASS
                          : BASE_INPUT_CLASS;

                        const sellVal = Number(
                          draft.sell_price ?? v.sell_price
                        );
                        const shopeeVal =
                          draft.shopee_price !== undefined
                            ? draft.shopee_price === ""
                              ? null
                              : Number(draft.shopee_price)
                            : v.shopee_price;
                        const overShopee =
                          shopeeVal !== null &&
                          shopeeVal > 0 &&
                          sellVal > shopeeVal;
                        const currentStock = Number(v.stock_qty ?? 0);
                        const stockInputVal =
                          draft.stock_qty !== undefined
                            ? draft.stock_qty
                            : currentStock;
                        const isSaving = savingVariantId === v.id;
                        const isOut = currentStock <= 0;
                        const isLow =
                          currentStock > 0 &&
                          currentStock <= LOW_STOCK_THRESHOLD;
                        const canDeleteVariant = variants.length > 1;

                        return (
                          <tr
                            key={v.id}
                            className={`transition-colors ${
                              isDirty ? "bg-sand/70" : "hover:bg-canvas/45"
                            }`}
                          >
                            <td className="py-3 pl-4 pr-3 align-top sm:pl-5">
                              <label
                                htmlFor={`size-${v.id}`}
                                className="sr-only"
                              >
                                Label ukuran {product.name} {v.size_label}
                              </label>
                              <input
                                id={`size-${v.id}`}
                                type="text"
                                value={draft.size_label ?? v.size_label}
                                onChange={(e) =>
                                  setVariantDrafts((prev) => ({
                                    ...prev,
                                    [v.id]: {
                                      ...prev[v.id],
                                      size_label: e.target.value,
                                    },
                                  }))
                                }
                                className={`${inputClass} w-32 font-semibold`}
                              />
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    isOut
                                      ? "bg-[var(--tint-chili-soft)] text-chili-hover"
                                      : isLow
                                      ? "bg-sand text-amber-ink"
                                      : "bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]"
                                  }`}
                                >
                                  {isOut
                                    ? "Habis"
                                    : isLow
                                    ? "Menipis"
                                    : "Tersedia"}
                                </span>
                                {isDirty && (
                                  <span className="text-[11px] font-medium text-amber-ink">
                                    Belum disimpan
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="py-3 px-2 align-top">
                              <label
                                htmlFor={`weight-${v.id}`}
                                className="sr-only"
                              >
                                Berat gram {product.name} {v.size_label}
                              </label>
                              <input
                                id={`weight-${v.id}`}
                                type="number"
                                min="0"
                                value={
                                  draft.weight_grams ?? v.weight_grams ?? 0
                                }
                                onChange={(e) =>
                                  setVariantDrafts((prev) => ({
                                    ...prev,
                                    [v.id]: {
                                      ...prev[v.id],
                                      weight_grams: e.target.value,
                                    },
                                  }))
                                }
                                className={`${inputClass} w-20 tabular-nums`}
                              />
                            </td>

                            <td className="py-3 px-2 align-top">
                              <label
                                htmlFor={`base-${v.id}`}
                                className="sr-only"
                              >
                                Harga dasar {product.name} {v.size_label}
                              </label>
                              <input
                                id={`base-${v.id}`}
                                type="number"
                                min="0"
                                value={draft.base_price ?? v.base_price}
                                onChange={(e) =>
                                  setVariantDrafts((prev) => ({
                                    ...prev,
                                    [v.id]: {
                                      ...prev[v.id],
                                      base_price: e.target.value,
                                    },
                                  }))
                                }
                                className={`${inputClass} w-24 tabular-nums`}
                              />
                            </td>

                            <td className="py-3 px-2 align-top">
                              <label
                                htmlFor={`sell-${v.id}`}
                                className="sr-only"
                              >
                                Harga jual {product.name} {v.size_label}
                              </label>
                              <input
                                id={`sell-${v.id}`}
                                type="number"
                                min="0"
                                value={draft.sell_price ?? v.sell_price}
                                onChange={(e) =>
                                  setVariantDrafts((prev) => ({
                                    ...prev,
                                    [v.id]: {
                                      ...prev[v.id],
                                      sell_price: e.target.value,
                                    },
                                  }))
                                }
                                className={`${inputClass} w-24 tabular-nums ${
                                  overShopee
                                    ? "border-chili/70 focus:border-chili"
                                    : ""
                                }`}
                              />
                              {overShopee && (
                                <p className="mt-1 text-[11px] font-semibold text-chili-hover">
                                  Melebihi harga Shopee
                                </p>
                              )}
                            </td>

                            <td className="py-3 px-2 align-top">
                              <label
                                htmlFor={`shopee-${v.id}`}
                                className="sr-only"
                              >
                                Harga Shopee {product.name} {v.size_label}
                              </label>
                              <input
                                id={`shopee-${v.id}`}
                                type="number"
                                min="0"
                                placeholder="Opsional"
                                value={
                                  draft.shopee_price ?? v.shopee_price ?? ""
                                }
                                onChange={(e) =>
                                  setVariantDrafts((prev) => ({
                                    ...prev,
                                    [v.id]: {
                                      ...prev[v.id],
                                      shopee_price: e.target.value,
                                    },
                                  }))
                                }
                                className={`${inputClass} w-24 tabular-nums placeholder:text-muted/75`}
                              />
                            </td>

                            <td className="py-3 px-2 align-top">
                              <div className="flex items-center gap-1.5">
                                <div
                                  className={`inline-flex items-center overflow-hidden rounded-lg border border-subtle transition-colors focus-within:border-ink ${
                                    isDirty ? "bg-surface" : "bg-canvas"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    disabled={isSaving || currentStock <= 0}
                                    onClick={() =>
                                      onQuickStockChange(
                                        product.name,
                                        v,
                                        currentStock - 1
                                      )
                                    }
                                    aria-label={`Kurangi stok ${product.name} ${v.size_label}`}
                                    className="flex h-10 w-9 items-center justify-center border-r border-subtle text-sm font-semibold text-ink transition-colors hover:bg-sand disabled:opacity-35"
                                  >
                                    -
                                  </button>
                                  <label
                                    htmlFor={`stock-${v.id}`}
                                    className="sr-only"
                                  >
                                    Jumlah stok {product.name} {v.size_label}
                                  </label>
                                  <input
                                    id={`stock-${v.id}`}
                                    type="number"
                                    min="0"
                                    value={stockInputVal}
                                    onChange={(e) =>
                                      setVariantDrafts((prev) => ({
                                        ...prev,
                                        [v.id]: {
                                          ...prev[v.id],
                                          stock_qty: e.target.value,
                                        },
                                      }))
                                    }
                                    className="h-10 w-14 bg-transparent px-1.5 text-center text-sm font-semibold text-ink tabular-nums focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() =>
                                      onQuickStockChange(
                                        product.name,
                                        v,
                                        currentStock + 1
                                      )
                                    }
                                    aria-label={`Tambah 1 stok ${product.name} ${v.size_label}`}
                                    className="flex h-10 w-9 items-center justify-center border-l border-subtle text-sm font-semibold text-ink transition-colors hover:bg-sand disabled:opacity-35"
                                  >
                                    +
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={() =>
                                    onQuickStockChange(
                                      product.name,
                                      v,
                                      currentStock + 5
                                    )
                                  }
                                  aria-label={`Tambah 5 stok ${product.name} ${v.size_label}`}
                                  className="min-h-8 rounded-full border border-subtle bg-surface px-2.5 text-[11px] font-semibold text-forest transition-colors hover:border-[var(--tint-forest-border)] hover:bg-[var(--tint-forest-soft)] disabled:opacity-35"
                                >
                                  +5
                                </button>
                                <button
                                  type="button"
                                  disabled={isSaving || isOut}
                                  onClick={() =>
                                    onQuickStockChange(product.name, v, 0)
                                  }
                                  aria-label={`Set stok habis untuk ${product.name} ${v.size_label}`}
                                  className="min-h-8 rounded-full border border-subtle bg-surface px-2.5 text-[11px] font-semibold text-muted transition-colors hover:border-chili/40 hover:bg-[var(--tint-chili-soft)] hover:text-chili-hover disabled:opacity-35"
                                >
                                  Habis
                                </button>
                              </div>
                            </td>

                            <td className="py-3 pl-2 pr-4 align-top text-right sm:pr-5">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={!isDirty || isSaving}
                                  onClick={() => onSaveVariant(product.name, v)}
                                  className={`min-h-10 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                                    isDirty
                                      ? "bg-ink text-canvas hover:opacity-90 disabled:opacity-50"
                                      : "border border-subtle bg-transparent text-muted/50"
                                  }`}
                                >
                                  {isSaving ? "Menyimpan..." : "Simpan"}
                                </button>
                                <button
                                  type="button"
                                  disabled={!canDeleteVariant || isSaving}
                                  title={
                                    canDeleteVariant
                                      ? `Hapus ukuran ${v.size_label}`
                                      : "Minimal harus ada 1 ukuran tersisa"
                                  }
                                  aria-label={`Hapus ukuran ${v.size_label} pada ${product.name}`}
                                  onClick={() =>
                                    onRequestDeleteVariant(product, v)
                                  }
                                  className="min-h-10 rounded-full px-2.5 text-xs font-semibold text-muted transition-colors hover:bg-[var(--tint-chili-soft)] hover:text-chili-hover disabled:opacity-30"
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-subtle bg-canvas/35 px-4 py-3 sm:px-5 rounded-b-2xl">
                  {isAddingVariant ? (
                    <form
                      onSubmit={(e) => onCreateVariant(e, product)}
                      className="space-y-3 rounded-xl border border-subtle bg-surface p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-ink">
                          Tambah Ukuran Baru untuk {product.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => setAddingVariantForProductId("")}
                          className="text-xs font-semibold text-muted transition-colors hover:text-ink"
                        >
                          Batal
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                        <div>
                          <label
                            htmlFor={`add-size-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Label Ukuran
                          </label>
                          <input
                            id={`add-size-${product.id}`}
                            type="text"
                            required
                            value={newVariantDraft.size_label}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                size_label: e.target.value,
                              }))
                            }
                            placeholder="Contoh: 1 kg"
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`add-weight-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Berat (g)
                          </label>
                          <input
                            id={`add-weight-${product.id}`}
                            type="number"
                            min="0"
                            value={newVariantDraft.weight_grams}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                weight_grams: e.target.value,
                              }))
                            }
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink tabular-nums transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`add-base-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Dasar
                          </label>
                          <input
                            id={`add-base-${product.id}`}
                            type="number"
                            min="0"
                            value={newVariantDraft.base_price}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                base_price: e.target.value,
                              }))
                            }
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink tabular-nums transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`add-sell-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Jual Web
                          </label>
                          <input
                            id={`add-sell-${product.id}`}
                            type="number"
                            min="0"
                            value={newVariantDraft.sell_price}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                sell_price: e.target.value,
                              }))
                            }
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink tabular-nums transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`add-shopee-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Shopee
                          </label>
                          <input
                            id={`add-shopee-${product.id}`}
                            type="number"
                            min="0"
                            placeholder="Opsional"
                            value={newVariantDraft.shopee_price}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                shopee_price: e.target.value,
                              }))
                            }
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm text-ink tabular-nums placeholder:text-muted/75 transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`add-stock-${product.id}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Stok Awal
                          </label>
                          <input
                            id={`add-stock-${product.id}`}
                            type="number"
                            min="0"
                            value={newVariantDraft.stock_qty}
                            onChange={(e) =>
                              setNewVariantDraft((d) => ({
                                ...d,
                                stock_qty: e.target.value,
                              }))
                            }
                            className="mt-1 min-h-10 w-full rounded-lg border border-subtle bg-canvas px-2.5 text-sm font-semibold text-ink tabular-nums transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={creatingVariant}
                          onClick={() => setAddingVariantForProductId("")}
                          className="min-h-10 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={creatingVariant}
                          className="min-h-10 rounded-full bg-forest px-4 text-xs font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                        >
                          {creatingVariant
                            ? "Menyimpan..."
                            : "Simpan Ukuran Baru"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenAddVariantForm(product)}
                      className="min-h-9 inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand"
                    >
                      <span aria-hidden="true">+</span>
                      <span>Tambah Ukuran</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
