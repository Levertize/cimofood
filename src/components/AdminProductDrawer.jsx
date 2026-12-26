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

const DRAWER_INPUT_CLASS =
  "mt-1.5 min-h-11 w-full rounded-lg border border-subtle bg-canvas px-3 text-sm text-ink placeholder:text-muted transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none";

const VARIANT_INPUT_CLASS =
  "mt-1 min-h-10 w-full rounded-lg border border-subtle bg-surface px-2.5 text-sm text-ink placeholder:text-muted/75 transition-colors hover:border-control/70 focus:border-ink focus:outline-none";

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
  const [isDraggingFile, setIsDraggingFile] = useState(false);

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

  function applySelectedFile(file) {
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

  function handleImageSelect(e) {
    const file = e.target.files?.[0] || null;
    applySelectedFile(file);
  }

  function handleDropImage(e) {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0] || null;
    if (file) {
      applySelectedFile(file);
    }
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
          setFormError(
            `Harga pada baris "${row.size_label}" tidak boleh negatif.`
          );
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
            (isEdit
              ? "Gagal menyimpan perubahan produk."
              : "Gagal menambah produk.")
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
        className="fixed inset-0 bg-[#121110]/55 backdrop-blur-[2px]"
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
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-subtle bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4 sm:px-6">
          <div>
            <h2
              id="product-drawer-title"
              className="font-display text-2xl font-semibold tracking-tight text-ink"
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
            className="min-h-10 shrink-0 rounded-full border border-subtle bg-canvas px-4 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand disabled:opacity-50"
          >
            Tutup
          </button>
        </div>

        <form
          id="admin-product-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 space-y-5 sm:px-6"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-chili/50 bg-[var(--tint-chili-soft)] px-4 py-3 text-xs font-semibold text-chili-hover"
            >
              {formError}
            </div>
          )}

          <div className="rounded-xl border border-subtle bg-canvas/70 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="product-photo-frame h-28 w-36 shrink-0 overflow-hidden rounded-xl border border-subtle bg-sand">
                <img
                  src={displayedImage}
                  alt={name ? `Preview ${name}` : "Preview foto produk"}
                  width="288"
                  height="224"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex-1 space-y-2.5">
                <div>
                  <span className="block text-sm font-semibold text-ink">
                    Foto Produk (Opsional)
                  </span>
                  <p className="mt-0.5 text-xs text-muted">
                    JPG, PNG, atau WebP (maks. 2 MB). Jika belum ada foto,
                    produk tetap tersimpan dengan gambar bawaan.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  id="product-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="sr-only"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="product-image-input"
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingFile(true);
                    }}
                    onDragLeave={() => setIsDraggingFile(false)}
                    onDrop={handleDropImage}
                    className={`flex min-h-11 flex-1 min-w-[200px] items-center gap-3 rounded-xl border border-dashed px-3.5 py-2.5 text-xs transition-colors ${
                      isDraggingFile
                        ? "border-ink bg-sand"
                        : "border-subtle bg-surface hover:border-control hover:bg-sand/50"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-subtle bg-canvas text-ink"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        className="h-4 w-4"
                      >
                        <path
                          d="M10 13V4.5m0 0L6.75 7.75M10 4.5l3.25 3.25M4 13.5v1.25A1.25 1.25 0 0 0 5.25 16h9.5A1.25 1.25 0 0 0 16 14.75V13.5"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">
                        {imageFile
                          ? imageFile.name
                          : hasCustomImage
                          ? "Ganti Foto Produk"
                          : "Pilih atau Tarik Foto ke Sini"}
                      </span>
                      <span className="block text-[11px] text-muted tabular-nums">
                        {imageFile
                          ? `${Math.max(1, Math.round(imageFile.size / 1024))} KB siap diunggah`
                          : "Klik untuk memilih berkas foto"}
                      </span>
                    </span>
                  </label>

                  {hasCustomImage && (
                    <button
                      type="button"
                      onClick={handleResetImage}
                      className="min-h-10 rounded-full border border-subtle bg-surface px-3.5 text-xs font-semibold text-chili-hover transition-colors hover:border-chili/40 hover:bg-[var(--tint-chili-soft)]"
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
                className={DRAWER_INPUT_CLASS}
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
                      className={`min-h-11 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        selected
                          ? "border-ink bg-ink text-canvas"
                          : "border-subtle bg-canvas text-ink hover:border-control/70 hover:bg-sand"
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
              className="mt-1.5 w-full rounded-lg border border-subtle bg-canvas p-3 text-sm text-ink placeholder:text-muted transition-colors hover:border-control/70 focus:border-ink focus:bg-surface focus:outline-none"
            />
          </div>

          <label
            htmlFor="product-active-toggle"
            className="flex items-start gap-3 rounded-xl border border-subtle bg-canvas/70 p-3.5 transition-colors hover:border-control/70"
          >
            <input
              id="product-active-toggle"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-subtle accent-forest"
            />
            <span className="text-sm leading-snug text-ink">
              <strong className="font-semibold">
                Tampilkan langsung di toko
              </strong>
              <span className="mt-0.5 block text-xs text-muted">
                Hilangkan centang jika ingin menyimpan produk sebagai Draft
                terlebih dahulu (tersembunyi dari pembeli).
              </span>
            </span>
          </label>

          {isEdit ? (
            <div className="rounded-xl border border-subtle bg-sand/60 px-4 py-3 text-xs leading-relaxed text-muted">
              Pengaturan harga, stok, dan tambah/hapus ukuran kemasan untuk{" "}
              <strong className="text-ink">{product.name}</strong> dapat diatur
              langsung pada tabel ukuran di kartu produk.
            </div>
          ) : (
            <div className="space-y-3 border-t border-subtle pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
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
                    className="min-h-9 rounded-full border border-subtle bg-canvas px-3.5 text-xs font-semibold text-ink transition-colors hover:border-control hover:bg-sand"
                  >
                    Reset Preset Standar
                  </button>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    className="min-h-9 rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-3.5 text-xs font-semibold text-[var(--tint-forest-ink)] transition-opacity hover:opacity-90"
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
                      className="rounded-xl border border-subtle bg-canvas/70 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink tabular-nums">
                          Ukuran #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={variants.length <= 1}
                          onClick={() => removeVariantRow(row._key)}
                          className="min-h-8 rounded-full px-2.5 text-xs font-semibold text-chili-hover transition-colors hover:bg-[var(--tint-chili-soft)] disabled:opacity-35"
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
                            className={VARIANT_INPUT_CLASS}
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
                            className={`${VARIANT_INPUT_CLASS} tabular-nums`}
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
                            className={`${VARIANT_INPUT_CLASS} font-semibold tabular-nums`}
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
                            className={`${VARIANT_INPUT_CLASS} tabular-nums`}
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
                            className={`${VARIANT_INPUT_CLASS} tabular-nums ${
                              overShopee
                                ? "border-chili/70 focus:border-chili"
                                : ""
                            }`}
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
                            className={`${VARIANT_INPUT_CLASS} tabular-nums`}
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

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-subtle bg-surface px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-11 rounded-full border border-subtle bg-canvas px-5 text-sm font-semibold text-ink transition-colors hover:border-control hover:bg-sand disabled:opacity-50"
          >
            Batal
          </button>
          <motion.button
            type="submit"
            form="admin-product-form"
            disabled={submitting}
            {...pressProps}
            className="min-h-11 rounded-full bg-chili px-6 text-sm font-semibold text-white transition-colors hover:bg-chili-hover disabled:opacity-60"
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

export function AdminProductDrawer({
  open,
  drawerKey,
  product,
  onClose,
  onSaved,
}) {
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

export function AdminConfirmDialog({ dialog, busy, onCancel, onConfirm }) {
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
            className="fixed inset-0 bg-[#121110]/55 backdrop-blur-[2px]"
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
            className="relative z-10 w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 shadow-2xl"
          >
            <h2
              id="confirm-dialog-title"
              className="font-display text-xl font-semibold tracking-tight text-ink"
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
              <p className="mt-3 rounded-xl border border-subtle bg-canvas/80 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                {dialog.note}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="min-h-11 rounded-full border border-subtle bg-canvas px-4 text-sm font-semibold text-ink transition-colors hover:border-control hover:bg-sand disabled:opacity-50"
              >
                Batal
              </button>
              <motion.button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                {...pressProps}
                className="min-h-11 rounded-full bg-chili px-5 text-sm font-semibold text-white transition-colors hover:bg-chili-hover disabled:opacity-60"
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
