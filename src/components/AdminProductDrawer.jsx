"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import {
  DEFAULT_PRODUCT_IMAGE_URL,
  DEFAULT_VARIANT_PRESETS,
  PRODUCT_CATEGORIES,
} from "@/lib/constants";
import {
  EASE,
  TRANSITION,
  getPressProps,
  useSafeReducedMotion,
} from "@/lib/motion-tokens";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

let rowCounter = 1;
function makeVariantRow(preset = {}) {
  rowCounter += 1;
  return {
    _key: `vr-${rowCounter}-${Date.now()}`,
    size_label: preset.size_label ?? "",
    weight_grams: preset.weight_grams ?? 250,
    base_price: preset.base_price ?? 0,
    sell_price: preset.sell_price ?? 0,
    shopee_price: preset.shopee_price ?? "",
    stock_qty: preset.stock_qty ?? 20,
  };
}

function buildPresetRows(category) {
  const source =
    DEFAULT_VARIANT_PRESETS[category] || DEFAULT_VARIANT_PRESETS.varian;
  return source.map((item) => makeVariantRow(item));
}

function ProductDrawerForm({ product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion);
  const drawerRef = useRef(null);
  const fileInputRef = useRef(null);
  const [variantsListRef] = useAutoAnimate({
    duration: 220,
    easing: "ease-out",
  });

  const [name, setName] = useState(product?.name || "");
  const [category, setCategory] = useState(product?.category || "varian");
  const [description, setDescription] = useState(product?.description || "");
  const [isActive, setIsActive] = useState(
    product ? Boolean(product.is_active) : true
  );
  const [variants, setVariants] = useState(() =>
    isEdit ? [] : buildPresetRows("varian")
  );
  const [variantsTouched, setVariantsTouched] = useState(false);

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const previewUrlRef = useRef("");
  const [removeImage, setRemoveImage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    drawerRef.current?.focus();
    function handleKeyDown(e) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const displayedImage = imageFile
    ? previewUrl || DEFAULT_PRODUCT_IMAGE_URL
    : removeImage
    ? DEFAULT_PRODUCT_IMAGE_URL
    : product?.image_url || DEFAULT_PRODUCT_IMAGE_URL;

  const hasCustomImage =
    Boolean(imageFile) ||
    (!removeImage &&
      Boolean(product?.image_url) &&
      product.image_url !== DEFAULT_PRODUCT_IMAGE_URL);

  function handleCategoryChange(nextCategory) {
    setCategory(nextCategory);
    if (!isEdit && !variantsTouched) {
      setVariants(buildPresetRows(nextCategory));
    }
  }

  function handleApplyPreset() {
    setVariants(buildPresetRows(category));
    setVariantsTouched(false);
  }

  function replacePreviewUrl(nextUrl) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    previewUrlRef.current = nextUrl;
    setPreviewUrl(nextUrl);
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0] || null;
    setFormError("");
    if (!file) {
      setImageFile(null);
      replacePreviewUrl("");
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setFormError("Format foto harus JPG, PNG, atau WebP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError("Ukuran foto maksimal 2 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setRemoveImage(false);
    setImageFile(file);
    replacePreviewUrl(URL.createObjectURL(file));
  }

  function handleResetImage() {
    setImageFile(null);
    replacePreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (isEdit) {
      setRemoveImage(true);
    }
  }

  function updateVariantField(rowKey, field, value) {
    setVariantsTouched(true);
    setVariants((prev) =>
      prev.map((row) => (row._key === rowKey ? { ...row, [field]: value } : row))
    );
  }

  function addVariantRow() {
    setVariantsTouched(true);
    setVariants((prev) => [
      ...prev,
      makeVariantRow({
        size_label: "",
        weight_grams: 250,
        base_price: 15000,
        sell_price: 18000,
        shopee_price: "",
        stock_qty: 20,
      }),
    ]);
  }

  function removeVariantRow(rowKey) {
    if (variants.length <= 1) return;
    setVariantsTouched(true);
    setVariants((prev) => prev.filter((row) => row._key !== rowKey));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setFormError("Nama produk wajib diisi minimal 2 karakter.");
      return;
    }

    if (!isEdit) {
      if (variants.length === 0) {
        setFormError("Tambahkan minimal 1 ukuran kemasan untuk produk baru.");
        return;
      }
      for (let i = 0; i < variants.length; i += 1) {
        const row = variants[i];
        if (!String(row.size_label || "").trim()) {
          setFormError(`Label ukuran pada baris ke-${i + 1} wajib diisi.`);
          return;
        }
        if (Number(row.sell_price) < 0 || Number(row.base_price) < 0) {
          setFormError(`Harga pada baris "${row.size_label}" tidak boleh negatif.`);
          return;
        }
        if (Number(row.stock_qty) < 0) {
          setFormError(`Stok pada baris "${row.size_label}" minimal 0.`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", cleanName);
      formData.append("category", category);
      formData.append("description", description.trim());
      formData.append("is_active", String(isActive));

      if (isEdit) {
        formData.append("productId", product.id);
        if (removeImage && !imageFile) {
          formData.append("removeImage", "true");
        }
      } else {
        const cleanVariants = variants.map((v) => ({
          size_label: String(v.size_label || "").trim(),
          weight_grams: Math.max(0, Math.round(Number(v.weight_grams || 0))),
          base_price: Math.max(0, Math.round(Number(v.base_price || 0))),
          sell_price: Math.max(0, Math.round(Number(v.sell_price || 0))),
          shopee_price:
            v.shopee_price === "" || v.shopee_price === null
              ? null
              : Math.max(0, Math.round(Number(v.shopee_price))),
          stock_qty: Math.max(0, Math.round(Number(v.stock_qty || 0))),
        }));
        formData.append("variants", JSON.stringify(cleanVariants));
      }

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const res = await fetch("/api/admin/products", {
        method: isEdit ? "PATCH" : "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (isEdit ? "Gagal menyimpan perubahan produk." : "Gagal menambah produk.")
        );
      }

      onSaved(data.product, isEdit);
    } catch (err) {
      setFormError(err.message || "Terjadi kesalahan saat menyimpan produk.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={reduceMotion ? TRANSITION.instant : { duration: 0.2 }}
        className="fixed inset-0 bg-[#121110]/60 backdrop-blur-[1px]"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />
      <motion.aside
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-drawer-title"
        initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
        animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { x: "100%" }}
        transition={
          reduceMotion
            ? TRANSITION.instant
            : { duration: 0.28, ease: EASE.out }
        }
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-control bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-subtle px-6 py-4">
          <div>
            <h2
              id="product-drawer-title"
              className="font-display text-2xl font-bold text-ink"
            >
              {isEdit ? `Edit ${product.name}` : "Tambah Produk Baru"}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {isEdit
                ? "Ubah info produk, kategori, foto, atau status tampil di toko."
                : "Lengkapi info produk dan ukuran awal. Preset 4 ukuran standar sudah disiapkan untuk kategori Varian Rasa."}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 shrink-0 rounded-md border border-control px-3.5 text-sm font-semibold text-ink hover:bg-sand disabled:opacity-50"
          >
            Tutup
          </button>
        </div>

        <form
          id="admin-product-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-chili bg-[var(--tint-chili-soft)] px-4 py-3 text-xs font-semibold text-chili-hover"
            >
              {formError}
            </div>
          )}

          <div className="rounded-xl border border-subtle bg-canvas p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-28 w-36 shrink-0 overflow-hidden rounded-xl border border-subtle bg-sand">
                <img
                  src={displayedImage}
                  alt={name ? `Preview ${name}` : "Preview foto produk"}
                  width="288"
                  height="224"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 space-y-2">
                <label
                  htmlFor="product-image-input"
                  className="block text-sm font-semibold text-ink"
                >
                  Foto Produk (Opsional)
                </label>
                <p className="text-xs text-muted">
                  Format JPG, PNG, atau WebP (maks. 2 MB). Jika belum ada foto,
                  produk tetap tersimpan dengan gambar bawaan.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    ref={fileInputRef}
                    id="product-image-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    className="block max-w-full rounded-md border border-control bg-surface px-2.5 py-2 text-xs text-ink"
                  />
                  {hasCustomImage && (
                    <button
                      type="button"
                      onClick={handleResetImage}
                      className="min-h-10 rounded-md border border-control bg-surface px-3 text-xs font-semibold text-chili-hover hover:bg-sand"
                    >
                      Pakai Gambar Bawaan
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-name-input"
                className="block text-sm font-semibold text-ink"
              >
                Nama Produk
              </label>
              <input
                id="product-name-input"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Cimoring Keju"
                className="mt-1.5 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm text-ink placeholder:text-muted"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-ink">
                Kategori Produk
              </span>
              <div
                role="radiogroup"
                aria-label="Kategori produk"
                className="mt-1.5 grid grid-cols-2 gap-2"
              >
                {PRODUCT_CATEGORIES.map((cat) => {
                  const selected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleCategoryChange(cat.id)}
                      className={`min-h-11 rounded-md border px-3 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-ink bg-ink text-canvas"
                          : "border-control bg-canvas text-ink hover:bg-sand"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="product-desc-input"
              className="block text-sm font-semibold text-ink"
            >
              Deskripsi Singkat
            </label>
            <textarea
              id="product-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan profil rasa, tekstur keripik, atau isi paket hampers..."
              className="mt-1.5 w-full rounded-md border border-control bg-canvas p-3 text-sm text-ink placeholder:text-muted"
            />
          </div>

          <label
            htmlFor="product-active-toggle"
            className="flex items-start gap-3 rounded-xl border border-subtle bg-canvas p-3.5"
          >
            <input
              id="product-active-toggle"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-control accent-forest"
            />
            <span className="text-sm leading-snug text-ink">
              <strong className="font-semibold">Tampilkan langsung di toko</strong>
              <span className="mt-0.5 block text-xs text-muted">
                Hilangkan centang jika ingin menyimpan produk sebagai Draft
                terlebih dahulu (tersembunyi dari pembeli).
              </span>
            </span>
          </label>

          {isEdit ? (
            <div className="rounded-xl border border-subtle bg-sand/70 px-4 py-3 text-xs leading-relaxed text-muted">
              Pengaturan harga, stok, dan tambah/hapus ukuran kemasan untuk{" "}
              <strong className="text-ink">{product.name}</strong> dapat diatur
              langsung pada tabel ukuran di kartu produk.
            </div>
          ) : (
            <div className="space-y-3 border-t border-subtle pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">
                    Ukuran Kemasan, Harga &amp; Stok Awal ({variants.length})
                  </h3>
                  <p className="text-xs text-muted">
                    Bebas ubah harga, tambah baris ukuran, atau hapus ukuran
                    yang tidak dijual.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleApplyPreset}
                    className="min-h-10 rounded-md border border-control bg-canvas px-3 text-xs font-semibold text-ink hover:bg-sand"
                  >
                    Reset Preset Standar
                  </button>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="min-h-10 rounded-md border border-forest bg-[var(--tint-forest-soft)] px-3 text-xs font-semibold text-[var(--tint-forest-ink)] hover:opacity-90"
                  >
                    + Tambah Baris Ukuran
                  </button>
                </div>
              </div>

              <div ref={variantsListRef} className="space-y-3">
                {variants.map((row, idx) => {
                  const overShopee =
                    row.shopee_price !== "" &&
                    Number(row.shopee_price) > 0 &&
                    Number(row.sell_price) > Number(row.shopee_price);

                  return (
                    <div
                      key={row._key}
                      className="rounded-xl border border-subtle bg-canvas p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-ink">
                          Ukuran #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={variants.length <= 1}
                          onClick={() => removeVariantRow(row._key)}
                          className="min-h-9 rounded-md px-2.5 text-xs font-semibold text-chili-hover hover:bg-sand disabled:opacity-40"
                        >
                          Hapus Baris
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor={`new-size-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Label Ukuran
                          </label>
                          <input
                            id={`new-size-${row._key}`}
                            type="text"
                            required
                            value={row.size_label}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "size_label",
                                e.target.value
                              )
                            }
                            placeholder="Contoh: 200 g"
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`new-weight-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Berat (gram)
                          </label>
                          <input
                            id={`new-weight-${row._key}`}
                            type="number"
                            min="0"
                            value={row.weight_grams}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "weight_grams",
                                e.target.value
                              )
                            }
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink tabular-nums"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`new-stock-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Stok Awal
                          </label>
                          <input
                            id={`new-stock-${row._key}`}
                            type="number"
                            min="0"
                            value={row.stock_qty}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "stock_qty",
                                e.target.value
                              )
                            }
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm font-semibold text-ink tabular-nums"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`new-base-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Dasar (Rp)
                          </label>
                          <input
                            id={`new-base-${row._key}`}
                            type="number"
                            min="0"
                            value={row.base_price}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "base_price",
                                e.target.value
                              )
                            }
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink tabular-nums"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`new-sell-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Jual Web (Rp)
                          </label>
                          <input
                            id={`new-sell-${row._key}`}
                            type="number"
                            min="0"
                            value={row.sell_price}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "sell_price",
                                e.target.value
                              )
                            }
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink tabular-nums"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`new-shopee-${row._key}`}
                            className="block text-[11px] font-semibold text-muted"
                          >
                            Harga Shopee (Opsional)
                          </label>
                          <input
                            id={`new-shopee-${row._key}`}
                            type="number"
                            min="0"
                            placeholder="Kosongkan jika sama"
                            value={row.shopee_price}
                            onChange={(e) =>
                              updateVariantField(
                                row._key,
                                "shopee_price",
                                e.target.value
                              )
                            }
                            className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink tabular-nums"
                          />
                        </div>
                      </div>

                      {overShopee && (
                        <p className="text-xs font-semibold text-chili-hover">
                          Perhatian: harga jual web melebihi harga Shopee.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </form>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-subtle bg-surface px-6 py-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 rounded-full border border-control bg-canvas px-5 text-sm font-semibold text-ink hover:bg-sand disabled:opacity-50"
          >
            Batal
          </button>
          <motion.button
            type="submit"
            form="admin-product-form"
            disabled={submitting}
            {...pressProps}
            className="min-h-11 rounded-full bg-chili px-6 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
          >
            {submitting
              ? "Menyimpan..."
              : isEdit
              ? "Simpan Perubahan Produk"
              : "Simpan Produk Baru"}
          </motion.button>
        </div>
      </motion.aside>
    </div>
  );
}

export function AdminProductDrawer({ open, drawerKey, product, onClose, onSaved }) {
  return (
    <AnimatePresence>
      {open && (
        <ProductDrawerForm
          key={drawerKey}
          product={product}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </AnimatePresence>
  );
}

export function AdminConfirmDialog({
  dialog,
  busy,
  onCancel,
  onConfirm,
}) {
  const reduceMotion = useSafeReducedMotion();
  const pressProps = getPressProps(reduceMotion, busy);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!dialog) return undefined;
    dialogRef.current?.focus();
    function handleKeyDown(e) {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dialog, busy, onCancel]);

  return (
    <AnimatePresence>
      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? TRANSITION.instant : { duration: 0.16 }}
            className="fixed inset-0 bg-[#121110]/65 backdrop-blur-[1px]"
            onClick={() => {
              if (!busy) onCancel();
            }}
            aria-hidden="true"
          />
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-desc"
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={
              reduceMotion
                ? TRANSITION.instant
                : { duration: 0.18, ease: EASE.out }
            }
            className="relative z-10 w-full max-w-md rounded-2xl border border-control bg-surface p-6 shadow-2xl"
          >
            <h2
              id="confirm-dialog-title"
              className="font-display text-xl font-bold text-ink"
            >
              {dialog.title}
            </h2>
            <p
              id="confirm-dialog-desc"
              className="mt-2 text-sm leading-relaxed text-muted"
            >
              {dialog.description}
            </p>
            {dialog.note && (
              <p className="mt-3 rounded-xl border border-subtle bg-canvas px-3.5 py-2.5 text-xs text-muted">
                {dialog.note}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="min-h-11 rounded-full border border-control bg-canvas px-4 text-sm font-semibold text-ink hover:bg-sand disabled:opacity-50"
              >
                Batal
              </button>
              <motion.button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                {...pressProps}
                className="min-h-11 rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors disabled:opacity-60"
              >
                {busy ? "Menghapus..." : dialog.confirmLabel || "Ya, Hapus"}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
