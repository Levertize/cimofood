"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { toast } from "sonner";
import {
  ADMIN_ORDER_STATUS_OPTIONS,
  DEFAULT_PRODUCT_IMAGE_URL,
  DEFAULT_QRIS_IMAGE_URL,
  LOW_STOCK_THRESHOLD,
  ORDER_STATUS_META,
  isUnpaidOrderStatus,
} from "@/lib/constants";
import {
  calculateSalesSummary,
  formatRupiah,
  getCourierLabel,
  getPaymentMethodLabel,
  normalizeWhatsapp,
  ordersToCsv,
} from "@/lib/pricing";
import {
  AdminConfirmDialog,
  AdminProductDrawer,
} from "./AdminProductDrawer";
import { OrderCountdown } from "./OrderCountdown";

const ORDER_TABS = [
  { id: "belum_bayar", label: "Belum Bayar" },
  { id: "verifikasi", label: "Cek Bukti Bayar" },
  { id: "dikemas", label: "Perlu Dikemas" },
  { id: "dikirim", label: "Dikirim" },
  { id: "riwayat", label: "Riwayat" },
  { id: "semua", label: "Semua" },
];

function getOrderToneBadgeClass(tone) {
  if (tone === "green") return "bg-forest text-white";
  if (tone === "forest-soft") {
    return "border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] text-[var(--tint-forest-ink)]";
  }
  if (tone === "ink") return "bg-ink text-canvas";
  if (tone === "red") return "bg-chili text-white";
  return "bg-amber-bg text-white";
}

function getInitialAdminOrderTab(orderList = []) {
  if (orderList.some((o) => o.status === "verifikasi_bayar")) {
    return "verifikasi";
  }
  if (orderList.some((o) => o.status === "dikemas" || o.status === "dibayar")) {
    return "dikemas";
  }
  if (orderList.some((o) => isUnpaidOrderStatus(o.status))) {
    return "belum_bayar";
  }
  if (orderList.some((o) => o.status === "dikirim")) {
    return "dikirim";
  }
  return "semua";
}

export function AdminDashboard({
  initialOrders,
  initialProducts,
  initialSettings,
  backendStatus,
  adminEmail,
  isPreviewMode,
}) {
  const router = useRouter();
  const [activeNav, setActiveNav] = useState("orders");
  const [orders, setOrders] = useState(initialOrders || []);
  const [products, setProducts] = useState(initialProducts || []);
  const [settings, setSettings] = useState(initialSettings);

  const [orderFilter, setOrderFilter] = useState(() =>
    getInitialAdminOrderTab(initialOrders || [])
  );
  const [historyFilter, setHistoryFilter] = useState("semua");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editShipping, setEditShipping] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editTracking, setEditTracking] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingOrder, setSavingOrder] = useState(false);
  const [quickUpdatingId, setQuickUpdatingId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [variantDrafts, setVariantDrafts] = useState({});
  const [savingVariantId, setSavingVariantId] = useState("");
  const [productFilter, setProductFilter] = useState("semua");
  const [productSearch, setProductSearch] = useState("");
  const [productDrawer, setProductDrawer] = useState({
    open: false,
    key: 0,
    product: null,
  });
  const [addingVariantForProductId, setAddingVariantForProductId] =
    useState("");
  const [newVariantDraft, setNewVariantDraft] = useState({
    size_label: "",
    weight_grams: "250",
    base_price: "15000",
    sell_price: "18000",
    shopee_price: "",
    stock_qty: "20",
  });
  const [creatingVariant, setCreatingVariant] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [deletingTarget, setDeletingTarget] = useState(false);
  const [productsListRef] = useAutoAnimate({
    duration: 240,
    easing: "ease-out",
  });

  const [reportRange, setReportRange] = useState("semua");
  const [reportNow, setReportNow] = useState(0);
  const [savingSettings, setSavingSettings] = useState(false);

  const [qrisFile, setQrisFile] = useState(null);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [packingFile, setPackingFile] = useState(null);
  const [uploadingPacking, setUploadingPacking] = useState(false);
  const [drawerFeedback, setDrawerFeedback] = useState("");
  const [drawerError, setDrawerError] = useState("");

  const modalRef = useRef(null);
  const qrisInputRef = useRef(null);
  const packingInputRef = useRef(null);

  useEffect(() => {
    if (!selectedOrder) return;
    function onKey(e) {
      if (e.key === "Escape") setSelectedOrder(null);
    }
    window.addEventListener("keydown", onKey);
    modalRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedOrder]);

  function openOrderDrawer(order) {
    setSelectedOrder(order);
    setEditShipping(String(order.shipping_cost ?? 0));
    setEditStatus(order.status);
    setEditTracking(order.tracking_number || "");
    setEditAddress(order.shipping_address || "");
    setEditNotes(order.notes || "");
    setPackingFile(null);
    if (packingInputRef.current) packingInputRef.current.value = "";
    setDrawerFeedback("");
    setDrawerError("");
    setErrorMsg("");
    setFeedback("");
  }

  async function refreshProductsStock() {
    try {
      const res = await fetch("/api/admin/variants");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      // Abaikan gangguan refresh sekunder
    }
  }

  async function quickUpdateOrderStatus(order, nextStatus) {
    setQuickUpdatingId(order.id);
    setErrorMsg("");
    setFeedback("");
    try {
      const wasCanceled = order.status === "dibatalkan";
      const willCancel = nextStatus === "dibatalkan";
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status.");

      const updated = {
        ...data.order,
        payment_proof_signed_url:
          data.order.payment_proof_signed_url ?? order.payment_proof_signed_url,
        packing_proof_signed_url:
          data.order.packing_proof_signed_url ?? order.packing_proof_signed_url,
      };
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      if (selectedOrder?.id === updated.id) {
        setSelectedOrder(updated);
        setEditStatus(updated.status);
      }
      if (wasCanceled !== willCancel) {
        await refreshProductsStock();
      }
      const label = ORDER_STATUS_META[updated.status]?.shortLabel || updated.status;
      const stockNote =
        !wasCanceled && willCancel
          ? " Stok produk otomatis dikembalikan."
          : wasCanceled && !willCancel
          ? " Stok produk otomatis disesuaikan."
          : "";
      setFeedback(
        `Pesanan ${updated.order_code} diperbarui menjadi ${label}.${stockNote}`
      );
      toast.success(`Status ${updated.order_code}: ${label}`, {
        description: stockNote.trim() || undefined,
      });
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal memperbarui status.");
    } finally {
      setQuickUpdatingId("");
    }
  }

  async function persistOrderUpdate(nextStatus = editStatus) {
    if (!selectedOrder) return;
    setSavingOrder(true);
    setErrorMsg("");
    setFeedback("");
    setDrawerFeedback("");
    setDrawerError("");

    try {
      const wasCanceled = selectedOrder.status === "dibatalkan";
      const willCancel = nextStatus === "dibatalkan";
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          shipping_cost: Number(editShipping || 0),
          status: nextStatus,
          tracking_number: editTracking,
          shipping_address: editAddress,
          notes: editNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui pesanan.");

      const updated = {
        ...data.order,
        payment_proof_signed_url:
          data.order.payment_proof_signed_url ??
          selectedOrder.payment_proof_signed_url,
        packing_proof_signed_url:
          data.order.packing_proof_signed_url ??
          selectedOrder.packing_proof_signed_url,
      };
      setEditStatus(updated.status);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setSelectedOrder(updated);
      if (wasCanceled !== willCancel) {
        await refreshProductsStock();
      }
      const label = ORDER_STATUS_META[updated.status]?.shortLabel || updated.status;
      const stockNote =
        !wasCanceled && willCancel
          ? " Stok produk otomatis dikembalikan."
          : wasCanceled && !willCancel
          ? " Stok produk otomatis disesuaikan."
          : "";
      const msg = `Pesanan ${updated.order_code} diperbarui (${label}).${stockNote}`;
      setDrawerFeedback(msg);
      setFeedback(msg);
      toast.success(`Pesanan ${updated.order_code} diperbarui`);
    } catch (err) {
      setDrawerError(err.message);
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal memperbarui pesanan.");
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleSaveOrder(e) {
    e.preventDefault();
    await persistOrderUpdate(editStatus);
  }

  async function handleUploadPackingProof() {
    if (!selectedOrder || !packingFile) return;
    setUploadingPacking(true);
    setDrawerError("");
    setDrawerFeedback("");
    setErrorMsg("");
    setFeedback("");
    try {
      const formData = new FormData();
      formData.append("orderId", selectedOrder.id);
      formData.append("proof", packingFile);

      const res = await fetch("/api/admin/orders/packing-proof", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah foto packing.");

      setOrders((prev) =>
        prev.map((o) => (o.id === data.order.id ? data.order : o))
      );
      setSelectedOrder(data.order);
      setPackingFile(null);
      if (packingInputRef.current) packingInputRef.current.value = "";
      const msg = `Foto bukti packing 4 lapis untuk ${data.order.order_code} berhasil diunggah.`;
      setDrawerFeedback(msg);
      setFeedback(msg);
    } catch (err) {
      setDrawerError(err.message);
    } finally {
      setUploadingPacking(false);
    }
  }

  async function handleRemovePackingProof() {
    if (!selectedOrder?.packing_proof_signed_url) return;
    setUploadingPacking(true);
    setDrawerError("");
    setDrawerFeedback("");
    try {
      const res = await fetch(
        `/api/admin/orders/packing-proof?orderId=${encodeURIComponent(
          selectedOrder.id
        )}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus foto packing.");

      setOrders((prev) =>
        prev.map((o) => (o.id === data.order.id ? data.order : o))
      );
      setSelectedOrder(data.order);
      const msg = `Foto bukti packing ${data.order.order_code} dihapus.`;
      setDrawerFeedback(msg);
      setFeedback(msg);
    } catch (err) {
      setDrawerError(err.message);
    } finally {
      setUploadingPacking(false);
    }
  }

  async function handleQuickStockChange(productName, variant, nextQty) {
    const safeQty = Math.max(0, Math.round(Number(nextQty)));
    setSavingVariantId(variant.id);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/variants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: variant.id,
          stock_qty: safeQty,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah jumlah stok.");

      setProducts((prev) =>
        prev.map((p) => ({
          ...p,
          variants: (p.variants || []).map((v) =>
            v.id === variant.id ? data.variant : v
          ),
        }))
      );
      setVariantDrafts((prev) => {
        if (!prev[variant.id]) return prev;
        const rest = { ...prev[variant.id] };
        delete rest.stock_qty;
        if (Object.keys(rest).length === 0) {
          const next = { ...prev };
          delete next[variant.id];
          return next;
        }
        return { ...prev, [variant.id]: rest };
      });

      const msg =
        safeQty === 0
          ? `${productName} (${variant.size_label}) ditandai Habis (stok 0).`
          : `Stok ${productName} (${variant.size_label}) diperbarui menjadi ${safeQty}.`;
      setFeedback(msg);
      toast.success(msg);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal mengubah jumlah stok.");
    } finally {
      setSavingVariantId("");
    }
  }

  async function handleSaveVariant(productName, variant) {
    const draft = variantDrafts[variant.id];
    if (!draft) return;
    setSavingVariantId(variant.id);
    setErrorMsg("");
    setFeedback("");

    try {
      const stockVal =
        draft.stock_qty !== undefined && draft.stock_qty !== ""
          ? Math.max(0, Math.round(Number(draft.stock_qty)))
          : Number(variant.stock_qty ?? 0);

      const res = await fetch("/api/admin/variants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: variant.id,
          size_label:
            draft.size_label !== undefined
              ? draft.size_label
              : variant.size_label,
          weight_grams:
            draft.weight_grams !== undefined
              ? draft.weight_grams
              : variant.weight_grams,
          stock_qty: stockVal,
          base_price: draft.base_price ?? variant.base_price,
          sell_price: draft.sell_price ?? variant.sell_price,
          shopee_price: draft.shopee_price ?? variant.shopee_price,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan perubahan.");

      setProducts((prev) =>
        prev.map((p) => ({
          ...p,
          variants: (p.variants || [])
            .map((v) => (v.id === variant.id ? data.variant : v))
            .sort(
              (a, b) => Number(a.weight_grams ?? 0) - Number(b.weight_grams ?? 0)
            ),
        }))
      );
      setVariantDrafts((prev) => {
        const next = { ...prev };
        delete next[variant.id];
        return next;
      });
      const msg = `${productName} (${data.variant.size_label}) disimpan (stok ${data.variant.stock_qty}).`;
      setFeedback(msg);
      toast.success(msg);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal menyimpan perubahan.");
    } finally {
      setSavingVariantId("");
    }
  }

  function openCreateProductDrawer() {
    setErrorMsg("");
    setFeedback("");
    setProductDrawer((prev) => ({
      open: true,
      key: prev.key + 1,
      product: null,
    }));
  }

  function openEditProductDrawer(product) {
    setErrorMsg("");
    setFeedback("");
    setProductDrawer((prev) => ({
      open: true,
      key: prev.key + 1,
      product,
    }));
  }

  function handleProductSaved(savedProduct, isEdit) {
    if (isEdit) {
      setProducts((prev) =>
        prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
      );
    } else {
      setProducts((prev) => [...prev, savedProduct]);
    }
    setProductDrawer((prev) => ({ ...prev, open: false }));
    const msg = isEdit
      ? `Produk ${savedProduct.name} berhasil diperbarui.`
      : `Produk baru ${savedProduct.name} berhasil ditambahkan (${
          (savedProduct.variants || []).length
        } ukuran).`;
    setFeedback(msg);
    toast.success(msg);
  }

  function openAddVariantForm(product) {
    setErrorMsg("");
    setFeedback("");
    setAddingVariantForProductId(product.id);
    setNewVariantDraft({
      size_label: "",
      weight_grams: product.category === "hampers" ? "750" : "250",
      base_price: product.category === "hampers" ? "60000" : "15000",
      sell_price: product.category === "hampers" ? "78000" : "18000",
      shopee_price: "",
      stock_qty: "20",
    });
  }

  async function handleCreateVariant(e, product) {
    e.preventDefault();
    if (!newVariantDraft.size_label.trim()) {
      setErrorMsg("Label ukuran baru wajib diisi.");
      return;
    }
    setCreatingVariant(true);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/variants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          size_label: newVariantDraft.size_label.trim(),
          weight_grams: Number(newVariantDraft.weight_grams || 0),
          base_price: Number(newVariantDraft.base_price || 0),
          sell_price: Number(newVariantDraft.sell_price || 0),
          shopee_price:
            newVariantDraft.shopee_price === ""
              ? null
              : Number(newVariantDraft.shopee_price),
          stock_qty: Number(newVariantDraft.stock_qty || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah ukuran baru.");

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? {
                ...p,
                variants: [...(p.variants || []), data.variant].sort(
                  (a, b) =>
                    Number(a.weight_grams ?? 0) - Number(b.weight_grams ?? 0)
                ),
              }
            : p
        )
      );
      setAddingVariantForProductId("");
      const msg = `Ukuran ${data.variant.size_label} ditambahkan ke ${product.name}.`;
      setFeedback(msg);
      toast.success(msg);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal menambah ukuran baru.");
    } finally {
      setCreatingVariant(false);
    }
  }

  function requestDeleteProduct(product) {
    const variantCount = (product.variants || []).length;
    setConfirmDialog({
      type: "product",
      product,
      title: `Hapus ${product.name}?`,
      description: `Produk ini beserta ${variantCount} ukuran kemasannya akan dihapus permanen dari daftar toko.`,
      note: "Riwayat pesanan dan rekap omzet lama tetap aman karena data transaksi menyimpan salinan nama dan harga saat dibeli. Jika hanya ingin berhenti menjual sementara, gunakan tombol Sembunyikan dari Toko.",
      confirmLabel: "Ya, Hapus Produk",
    });
  }

  function requestDeleteVariant(product, variant) {
    setConfirmDialog({
      type: "variant",
      product,
      variant,
      title: `Hapus ukuran ${variant.size_label}?`,
      description: `Ukuran ${variant.size_label} dari ${product.name} akan dihapus permanen.`,
      note: "Riwayat pesanan sebelumnya tidak ikut terhapus.",
      confirmLabel: "Ya, Hapus Ukuran",
    });
  }

  async function handleConfirmDelete() {
    if (!confirmDialog) return;
    setDeletingTarget(true);
    setErrorMsg("");
    setFeedback("");
    try {
      if (confirmDialog.type === "product") {
        const target = confirmDialog.product;
        const res = await fetch(
          `/api/admin/products?productId=${encodeURIComponent(target.id)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal menghapus produk.");

        setProducts((prev) => prev.filter((p) => p.id !== target.id));
        const msg = `Produk ${target.name} berhasil dihapus.`;
        setFeedback(msg);
        toast.success(msg);
      } else if (confirmDialog.type === "variant") {
        const { product, variant } = confirmDialog;
        const res = await fetch(
          `/api/admin/variants?variantId=${encodeURIComponent(variant.id)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal menghapus ukuran.");

        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id
              ? {
                  ...p,
                  variants: (p.variants || []).filter(
                    (v) => v.id !== variant.id
                  ),
                }
              : p
          )
        );
        setVariantDrafts((prev) => {
          if (!prev[variant.id]) return prev;
          const next = { ...prev };
          delete next[variant.id];
          return next;
        });
        const msg = `Ukuran ${variant.size_label} pada ${product.name} dihapus.`;
        setFeedback(msg);
        toast.success(msg);
      }
      setConfirmDialog(null);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal menghapus data.");
    } finally {
      setDeletingTarget(false);
    }
  }

  async function handleToggleProductActive(product) {
    setSavingVariantId(product.id);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/variants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          is_active: !product.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status produk.");

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: data.product.is_active } : p
        )
      );
      const msg = `${product.name} kini ${
        data.product.is_active ? "tampil di toko" : "disembunyikan (draft)"
      }.`;
      setFeedback(msg);
      toast.success(msg);
    } catch (err) {
      setErrorMsg(err.message);
      toast.error(err.message || "Gagal mengubah status produk.");
    } finally {
      setSavingVariantId("");
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_whatsapp: settings?.admin_whatsapp || "",
          bank_info: settings?.bank_info || "",
          packing_fee: settings?.packing_fee ?? 2000,
          pirt_number: settings?.pirt_number || "",
          halal_number: settings?.halal_number || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan pengaturan.");
      setSettings(data.settings);
      setFeedback("Pengaturan toko berhasil disimpan.");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleUploadQris() {
    if (!qrisFile) return;
    setUploadingQris(true);
    setErrorMsg("");
    setFeedback("");
    try {
      const formData = new FormData();
      formData.append("qris", qrisFile);

      const res = await fetch("/api/admin/settings/qris", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah gambar QRIS.");
      setSettings(data.settings);
      setQrisFile(null);
      if (qrisInputRef.current) qrisInputRef.current.value = "";
      setFeedback("Gambar QRIS resmi CimoFood berhasil diunggah.");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploadingQris(false);
    }
  }

  async function handleRemoveQris() {
    if (!settings?.qris_image_url) return;
    setUploadingQris(true);
    setErrorMsg("");
    setFeedback("");
    try {
      const res = await fetch("/api/admin/settings/qris", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus gambar QRIS.");
      setSettings(data.settings);
      setFeedback("Gambar QRIS resmi toko dihapus.");
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setUploadingQris(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/session", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  }

  const orderCounts = useMemo(() => {
    const belum_bayar = orders.filter((o) =>
      isUnpaidOrderStatus(o.status)
    ).length;
    const verifikasi = orders.filter(
      (o) => o.status === "verifikasi_bayar"
    ).length;
    const dikemas = orders.filter(
      (o) => o.status === "dikemas" || o.status === "dibayar"
    ).length;
    const dikirim = orders.filter((o) => o.status === "dikirim").length;
    const riwayat = orders.filter((o) =>
      ["selesai", "dibatalkan"].includes(o.status)
    ).length;
    return {
      belum_bayar,
      verifikasi,
      dikemas,
      dikirim,
      riwayat,
      semua: orders.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === "semua") return true;
      if (orderFilter === "belum_bayar") return isUnpaidOrderStatus(o.status);
      if (orderFilter === "verifikasi") return o.status === "verifikasi_bayar";
      if (orderFilter === "dikemas") {
        return o.status === "dikemas" || o.status === "dibayar";
      }
      if (orderFilter === "dikirim") return o.status === "dikirim";
      if (orderFilter === "riwayat") {
        if (!["selesai", "dibatalkan"].includes(o.status)) return false;
        if (historyFilter === "selesai") return o.status === "selesai";
        if (historyFilter === "dibatalkan") return o.status === "dibatalkan";
        return true;
      }
      return true;
    });
  }, [orders, orderFilter, historyFilter]);

  const hasCustomQris =
    Boolean(settings?.qris_image_url) &&
    settings.qris_image_url !== DEFAULT_QRIS_IMAGE_URL;

  const reportOrders = useMemo(() => {
    if (reportRange === "semua" || !reportNow) return orders;
    const days = reportRange === "hari" ? 1 : reportRange === "minggu" ? 7 : 30;
    const cutoff = reportNow - days * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= cutoff);
  }, [orders, reportRange, reportNow]);

  const productCounts = useMemo(() => {
    let varian = 0;
    let hampers = 0;
    let active = 0;
    let draft = 0;
    for (const p of products) {
      if (p.category === "hampers") hampers += 1;
      else varian += 1;
      if (p.is_active) active += 1;
      else draft += 1;
    }
    return {
      semua: products.length,
      varian,
      hampers,
      active,
      draft,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productFilter === "varian" && p.category !== "varian") return false;
      if (productFilter === "hampers" && p.category !== "hampers") return false;
      if (productFilter === "draft" && p.is_active) return false;
      if (!q) return true;
      const inName = String(p.name || "").toLowerCase().includes(q);
      const inDesc = String(p.description || "").toLowerCase().includes(q);
      const inSize = (p.variants || []).some((v) =>
        String(v.size_label || "").toLowerCase().includes(q)
      );
      return inName || inDesc || inSize;
    });
  }, [products, productFilter, productSearch]);

  const summary = useMemo(
    () => calculateSalesSummary(reportOrders),
    [reportOrders]
  );

  function handleDownloadCsv() {
    const csv = ordersToCsv(reportOrders);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-cimofood-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-subtle bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="font-display text-xl font-semibold tracking-tight text-ink"
            >
              CimoFood
            </Link>
            <span className="rounded-full border border-subtle bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-muted">
              Admin
            </span>
            <span className="hidden md:inline text-xs text-muted">
              {adminEmail}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {[
              { id: "orders", label: "Antrean Pesanan" },
              { id: "stock", label: "Produk & Stok" },
              { id: "reports", label: "Rekap & Pengaturan" },
            ].map((tab) => {
              const active = activeNav === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(tab.id);
                    setFeedback("");
                    setErrorMsg("");
                  }}
                  className={`min-h-10 rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm ${
                    active
                      ? "bg-ink text-canvas"
                      : "text-muted hover:bg-sand hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-10 rounded-full px-3.5 text-xs font-semibold text-chili-hover transition-colors hover:bg-sand sm:text-sm"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {isPreviewMode && (
          <div className="rounded-xl border border-amber-bg/45 bg-sand px-4 py-3 text-sm text-ink">
            <strong>Mode Preview Lokal:</strong> Data pesanan dan stok saat ini
            disimpan di penyimpanan lokal sementara. Sambungkan kredensial
            Supabase di <code>.env.local</code> sebelum toko resmi dibuka.
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3 text-sm font-medium text-[var(--tint-forest-ink)]"
          >
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-chili/50 bg-[var(--tint-chili-soft)] px-4 py-3 text-sm font-medium text-chili-hover"
          >
            {errorMsg}
          </div>
        )}

        {activeNav === "orders" && (
          <section className="space-y-4">
            {(orderCounts.verifikasi > 0 || orderCounts.dikemas > 0) && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-bg/50 bg-sand px-4 py-3 text-xs sm:text-sm"
              >
                <p className="font-semibold text-ink">
                  Perlu tindakan admin:{" "}
                  {orderCounts.verifikasi > 0 && (
                    <span className="text-chili-hover">
                      {orderCounts.verifikasi} bukti bayar menunggu verifikasi
                    </span>
                  )}
                  {orderCounts.verifikasi > 0 && orderCounts.dikemas > 0
                    ? " · "
                    : ""}
                  {orderCounts.dikemas > 0 && (
                    <span className="text-forest">
                      {orderCounts.dikemas} pesanan perlu dikemas &amp; difoto 4
                      lapis
                    </span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {orderCounts.verifikasi > 0 && orderFilter !== "verifikasi" && (
                    <button
                      type="button"
                      onClick={() => setOrderFilter("verifikasi")}
                      className="min-h-9 rounded-full bg-chili px-3.5 text-xs font-semibold text-white hover:bg-chili-hover"
                    >
                      Buka Cek Bukti Bayar
                    </button>
                  )}
                  {orderCounts.dikemas > 0 && orderFilter !== "dikemas" && (
                    <button
                      type="button"
                      onClick={() => setOrderFilter("dikemas")}
                      className="min-h-9 rounded-full bg-forest px-3.5 text-xs font-semibold text-white hover:opacity-95"
                    >
                      Buka Perlu Dikemas
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink tabular-nums">
                  {orderFilter === "belum_bayar"
                    ? `Belum Bayar (${filteredOrders.length})`
                    : orderFilter === "verifikasi"
                    ? `Cek Bukti Bayar (${filteredOrders.length})`
                    : orderFilter === "dikemas"
                    ? `Perlu Dikemas 4 Lapis (${filteredOrders.length})`
                    : orderFilter === "dikirim"
                    ? `Sedang Dikirim (${filteredOrders.length})`
                    : orderFilter === "riwayat"
                    ? `Riwayat Pesanan (${filteredOrders.length})`
                    : `Semua Pesanan (${filteredOrders.length})`}
                </h1>
                <p className="mt-0.5 max-w-2xl text-xs text-muted">
                  Alur Seller: verifikasi bukti bayar QRIS, kemas 4 lapis lalu
                  wajib unggah foto bukti packing sebelum menandai Dikirim.
                  Pesanan QRIS belum bayar otomatis batal dan mengembalikan stok
                  setelah 24 jam.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {ORDER_TABS.map((t) => {
                  const count = orderCounts[t.id] ?? 0;
                  const active = orderFilter === t.id;
                  const isUrgent =
                    (t.id === "verifikasi" || t.id === "dikemas") && count > 0;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setOrderFilter(t.id)}
                      className={`min-h-10 inline-flex items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-ink bg-ink text-canvas"
                          : "border-subtle bg-surface text-ink hover:bg-sand"
                      }`}
                    >
                      <span>{t.label}</span>
                      <span
                        className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          active
                            ? "bg-canvas text-ink"
                            : isUrgent
                            ? "bg-chili text-white"
                            : "bg-sand text-ink"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {orderFilter === "riwayat" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted">
                  Filter Riwayat:
                </span>
                {[
                  { id: "semua", label: "Semua Riwayat" },
                  { id: "selesai", label: "Selesai" },
                  { id: "dibatalkan", label: "Dibatalkan" },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setHistoryFilter(sub.id)}
                    className={`min-h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      historyFilter === sub.id
                        ? "border-forest bg-forest text-white"
                        : "border-subtle bg-surface text-ink hover:bg-sand"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}

            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
                <p className="font-semibold text-ink">
                  {orderFilter === "belum_bayar"
                    ? "Tidak ada pesanan yang menunggu pembayaran QRIS."
                    : orderFilter === "verifikasi"
                    ? "Belum ada bukti pembayaran QRIS yang menunggu verifikasi."
                    : orderFilter === "dikemas"
                    ? "Belum ada pesanan yang menunggu pengemasan 4 lapis."
                    : orderFilter === "dikirim"
                    ? "Belum ada pesanan yang sedang dalam pengiriman."
                    : orderFilter === "riwayat"
                    ? "Belum ada riwayat pesanan selesai atau dibatalkan."
                    : "Belum ada pesanan tercatat."}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {orderFilter === "verifikasi"
                    ? "Begitu pembeli mengunggah foto bukti bayar QRIS, pesanan otomatis masuk ke tab ini."
                    : orderFilter === "dikemas"
                    ? "Pesanan COD tunai dan QRIS yang sudah diverifikasi akan masuk ke sini untuk dikemas & difoto."
                    : orderFilter === "riwayat"
                    ? "Pesanan yang Selesai atau Dibatalkan tersimpan otomatis di Riwayat."
                    : "Cek tab tahap lain atau tunggu pesanan baru masuk dari halaman katalog."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-subtle bg-surface">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="border-b border-subtle bg-sand text-xs font-semibold text-ink">
                    <tr>
                      <th className="px-4 py-3.5">Kode &amp; Tanggal</th>
                      <th className="px-4 py-3.5">Pembeli &amp; Pengantaran</th>
                      <th className="px-4 py-3.5">Rincian Item</th>
                      <th className="px-4 py-3.5">Total + Ongkir</th>
                      <th className="px-4 py-3.5">Status &amp; Bukti</th>
                      <th className="px-4 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {filteredOrders.map((order) => {
                      const meta = ORDER_STATUS_META[order.status] || {
                        shortLabel: order.status,
                        tone: "amber",
                      };
                      const isUnpaid = isUnpaidOrderStatus(order.status);
                      const isVerifying = order.status === "verifikasi_bayar";
                      const isPacking =
                        order.status === "dikemas" || order.status === "dibayar";
                      const isShipped = order.status === "dikirim";
                      const hasPackingPhoto = Boolean(
                        order.packing_proof_signed_url
                      );
                      const busy = quickUpdatingId === order.id;

                      return (
                        <tr key={order.id} className="hover:bg-canvas">
                          <td className="px-4 py-3.5 align-top space-y-1">
                            <p className="font-bold text-ink tabular-nums">
                              {order.order_code}
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              {new Date(order.created_at).toLocaleString(
                                "id-ID",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </p>
                            {isUnpaid && order.payment_method !== "cod_tunai" && (
                              <OrderCountdown
                                expiresAt={order.payment_expires_at}
                                createdAt={order.created_at}
                                compact
                              />
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <p className="font-semibold text-ink">
                              {order.customer_name}
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                              HP/WA: {order.customer_whatsapp}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-forest">
                              {getCourierLabel(order.courier)}
                            </p>
                            <span className="mt-1 inline-flex rounded border border-subtle bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink">
                              {getPaymentMethodLabel(order.payment_method)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 align-top">
                            <ul className="space-y-0.5 text-xs text-ink">
                              {(order.items || []).map((it, idx) => (
                                <li key={it.id || idx}>
                                  {it.product_name} ({it.size_label}) x
                                  {it.quantity}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="px-4 py-3.5 align-top tabular-nums">
                            <p className="font-bold text-ink">
                              {formatRupiah(order.total_amount)}
                            </p>
                            <p className="text-xs text-muted">
                              Ongkir: {formatRupiah(order.shipping_cost)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 align-top space-y-1">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getOrderToneBadgeClass(
                                meta.tone
                              )}`}
                            >
                              {meta.shortLabel}
                            </span>
                            {order.payment_proof_signed_url && (
                              <p className="text-[11px] font-semibold text-forest">
                                Bukti bayar masuk
                              </p>
                            )}
                            {hasPackingPhoto ? (
                              <p className="text-[11px] font-semibold text-forest">
                                Foto packing siap
                              </p>
                            ) : (
                              isPacking && (
                                <p className="text-[11px] font-semibold text-amber-ink">
                                  Belum foto packing
                                </p>
                              )
                            )}
                            {order.tracking_number && (
                              <p className="text-[11px] text-muted tabular-nums">
                                Resi: {order.tracking_number}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-top text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {isVerifying && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    quickUpdateOrderStatus(order, "dikemas")
                                  }
                                  className="min-h-11 rounded-md bg-forest px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                                >
                                  {busy ? "..." : "Terima Bayar & Kemas"}
                                </button>
                              )}
                              {isPacking &&
                                (hasPackingPhoto ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      quickUpdateOrderStatus(order, "dikirim")
                                    }
                                    className="min-h-11 rounded-md bg-forest px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                                  >
                                    {busy ? "..." : "Kirim Pesanan"}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openOrderDrawer(order)}
                                    className="min-h-11 rounded-md bg-amber-bg px-3 text-xs font-semibold text-white hover:opacity-95"
                                  >
                                    Upload Foto Packing
                                  </button>
                                ))}
                              {isShipped && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    quickUpdateOrderStatus(order, "selesai")
                                  }
                                  className="min-h-11 rounded-md bg-forest px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                                >
                                  {busy ? "Menyimpan..." : "Tandai Selesai"}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openOrderDrawer(order)}
                                className="min-h-11 rounded-md border border-subtle bg-canvas px-3 text-xs font-semibold text-ink transition-colors hover:bg-sand"
                              >
                                Detail
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeNav === "stock" && (() => {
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
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink">
                    Manajemen Produk, Stok &amp; Harga
                  </h1>
                  <p className="mt-1 max-w-2xl text-sm text-muted">
                    Tambah, edit, sembunyikan, atau hapus produk Cimoring beserta
                    ukuran kemasannya. Jumlah stok otomatis berkurang saat
                    pembeli memesan di web dan menjadi Habis di angka 0.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openCreateProductDrawer}
                  className="min-h-11 inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover transition-colors lg:self-end"
                >
                  <span aria-hidden="true">+</span>
                  <span>Tambah Produk</span>
                </button>
              </div>

              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Total Produk
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                    {productCounts.semua} produk
                  </dd>
                  <p className="text-[11px] text-muted tabular-nums">
                    {productCounts.active} tampil, {productCounts.draft} draft
                  </p>
                </div>
                <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Stok Aman
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold text-forest tabular-nums">
                    {readyCount} ukuran
                  </dd>
                  <p className="text-[11px] text-muted">
                    Stok di atas {LOW_STOCK_THRESHOLD}
                  </p>
                </div>
                <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Menipis (1-{LOW_STOCK_THRESHOLD})
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold text-amber-ink tabular-nums">
                    {lowCount} ukuran
                  </dd>
                  <p className="text-[11px] text-muted">Perlu segera restok</p>
                </div>
                <div className="rounded-xl border border-subtle bg-surface px-4 py-3">
                  <dt className="text-[11px] font-medium text-muted">
                    Habis (0)
                  </dt>
                  <dd className="mt-0.5 text-lg font-bold text-chili-hover tabular-nums">
                    {emptyCount} ukuran
                  </dd>
                  <p className="text-[11px] text-muted">Otomatis nonaktif</p>
                </div>
              </dl>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "semua", label: "Semua", count: productCounts.semua },
                    {
                      id: "varian",
                      label: "Varian Rasa",
                      count: productCounts.varian,
                    },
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
                            : "border-subtle bg-surface text-ink hover:bg-sand"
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
                  <input
                    id="admin-product-search"
                    type="text"
                    inputMode="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Cari nama produk atau ukuran..."
                    className="min-h-10 w-full rounded-md border border-control bg-surface px-3 pr-9 text-sm text-ink placeholder:text-muted"
                  />
                  {productSearch.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setProductSearch("")}
                      aria-label="Hapus pencarian produk"
                      className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-xs font-bold text-muted hover:text-ink"
                    >
                      x
                    </button>
                  )}
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-subtle bg-surface p-8 text-center">
                  <p className="font-display text-lg font-bold text-ink">
                    {products.length === 0
                      ? "Belum ada produk tersimpan."
                      : "Tidak ada produk yang cocok dengan filter ini."}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {products.length === 0
                      ? "Tambahkan varian Cimoring atau paket hampers pertama untuk mulai berjualan."
                      : "Ubah kata kunci pencarian atau tampilkan semua kategori produk."}
                  </p>
                  <div className="mt-4 flex justify-center gap-2.5">
                    {products.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductFilter("semua");
                          setProductSearch("");
                        }}
                        className="min-h-11 rounded-full border border-control bg-canvas px-5 text-sm font-semibold text-ink hover:bg-sand"
                      >
                        Reset Filter
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openCreateProductDrawer}
                      className="min-h-11 rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover"
                    >
                      + Tambah Produk
                    </button>
                  </div>
                </div>
              ) : (
                <div ref={productsListRef} className="space-y-5">
                  {filteredProducts.map((product) => {
                    const variants = product.variants || [];
                    const totalProductStock = variants.reduce(
                      (sum, v) => sum + Number(v.stock_qty ?? 0),
                      0
                    );
                    const isAddingVariant =
                      addingVariantForProductId === product.id;

                    return (
                      <div
                        key={product.id}
                        className="rounded-2xl border border-subtle bg-surface p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="flex items-start gap-3.5">
                            <img
                              src={
                                product.image_url || DEFAULT_PRODUCT_IMAGE_URL
                              }
                              alt={`Foto ${product.name}`}
                              width="64"
                              height="64"
                              className="h-16 w-16 shrink-0 rounded-xl border border-subtle bg-sand object-cover"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-display text-xl font-bold text-ink">
                                  {product.name}
                                </h2>
                                <span className="rounded-md border border-subtle bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">
                                  {product.category === "hampers"
                                    ? "Paket Hampers"
                                    : "Varian Rasa"}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    product.is_active
                                      ? "bg-forest text-white"
                                      : "border border-control bg-sand text-muted"
                                  }`}
                                >
                                  {product.is_active ? "Tampil di Toko" : "Draft"}
                                </span>
                                <span className="text-xs font-semibold text-muted tabular-nums">
                                  Total stok: {totalProductStock}
                                </span>
                              </div>
                              {product.description && (
                                <p className="mt-1 line-clamp-2 max-w-2xl text-xs leading-relaxed text-muted">
                                  {product.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditProductDrawer(product)}
                              className="min-h-11 rounded-full border border-control bg-canvas px-4 text-xs font-semibold text-ink hover:bg-sand"
                            >
                              Edit Produk
                            </button>
                            <button
                              type="button"
                              disabled={savingVariantId === product.id}
                              onClick={() => handleToggleProductActive(product)}
                              className="min-h-11 rounded-full border border-control bg-canvas px-4 text-xs font-semibold text-ink hover:bg-sand disabled:opacity-60"
                            >
                              {product.is_active
                                ? "Sembunyikan dari Toko"
                                : "Tampilkan di Toko"}
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteProduct(product)}
                              className="min-h-11 rounded-full border border-chili/45 bg-surface px-4 text-xs font-semibold text-chili-hover hover:bg-[var(--tint-chili-soft)]"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full min-w-[960px] text-left text-sm">
                            <thead className="border-b border-subtle text-xs font-semibold text-muted">
                              <tr>
                                <th className="py-2.5 pr-3">
                                  Ukuran &amp; Status
                                </th>
                                <th className="py-2.5 px-2.5">Berat (g)</th>
                                <th className="py-2.5 px-2.5">Harga Dasar</th>
                                <th className="py-2.5 px-2.5">
                                  Harga Jual Web
                                </th>
                                <th className="py-2.5 px-2.5">Harga Shopee</th>
                                <th className="py-2.5 px-2.5">Jumlah Stok</th>
                                <th className="py-2.5 pl-2.5 text-right">
                                  Aksi
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-subtle">
                              {variants.map((v) => {
                                const draft = variantDrafts[v.id] || {};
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
                                  <tr key={v.id}>
                                    <td className="py-3 pr-3 align-top">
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
                                        className="min-h-11 w-32 rounded-md border border-control bg-canvas px-2.5 text-sm font-semibold text-ink"
                                      />
                                      <div className="mt-1">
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
                                      </div>
                                    </td>
                                    <td className="py-3 px-2.5 align-top">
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
                                          draft.weight_grams ??
                                          v.weight_grams ??
                                          0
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
                                        className="min-h-11 w-20 rounded-md border border-control bg-canvas px-2 text-sm tabular-nums"
                                      />
                                    </td>
                                    <td className="py-3 px-2.5 align-top">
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
                                        className="min-h-11 w-24 rounded-md border border-control bg-canvas px-2.5 text-sm tabular-nums"
                                      />
                                    </td>
                                    <td className="py-3 px-2.5 align-top">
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
                                        className="min-h-11 w-24 rounded-md border border-control bg-canvas px-2.5 text-sm tabular-nums"
                                      />
                                      {overShopee && (
                                        <p className="mt-1 text-xs font-semibold text-chili-hover">
                                          Melebihi harga Shopee
                                        </p>
                                      )}
                                    </td>
                                    <td className="py-3 px-2.5 align-top">
                                      <label
                                        htmlFor={`shopee-${v.id}`}
                                        className="sr-only"
                                      >
                                        Harga Shopee {product.name}{" "}
                                        {v.size_label}
                                      </label>
                                      <input
                                        id={`shopee-${v.id}`}
                                        type="number"
                                        min="0"
                                        placeholder="Opsional"
                                        value={
                                          draft.shopee_price ??
                                          v.shopee_price ??
                                          ""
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
                                        className="min-h-11 w-24 rounded-md border border-control bg-canvas px-2.5 text-sm tabular-nums"
                                      />
                                    </td>
                                    <td className="py-3 px-2.5 align-top">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={
                                            isSaving || currentStock <= 0
                                          }
                                          onClick={() =>
                                            handleQuickStockChange(
                                              product.name,
                                              v,
                                              currentStock - 1
                                            )
                                          }
                                          aria-label={`Kurangi stok ${product.name} ${v.size_label}`}
                                          className="min-h-11 min-w-11 rounded-md border border-control bg-canvas text-sm font-bold text-ink hover:bg-sand disabled:opacity-40"
                                        >
                                          -
                                        </button>
                                        <label
                                          htmlFor={`stock-${v.id}`}
                                          className="sr-only"
                                        >
                                          Jumlah stok {product.name}{" "}
                                          {v.size_label}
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
                                          className="min-h-11 w-16 rounded-md border border-control bg-canvas px-2 text-center text-sm font-semibold tabular-nums"
                                        />
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() =>
                                            handleQuickStockChange(
                                              product.name,
                                              v,
                                              currentStock + 1
                                            )
                                          }
                                          aria-label={`Tambah 1 stok ${product.name} ${v.size_label}`}
                                          className="min-h-11 min-w-11 rounded-md border border-control bg-canvas text-sm font-bold text-ink hover:bg-sand disabled:opacity-40"
                                        >
                                          +
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isSaving}
                                          onClick={() =>
                                            handleQuickStockChange(
                                              product.name,
                                              v,
                                              currentStock + 5
                                            )
                                          }
                                          className="min-h-11 rounded-md border border-control bg-surface px-2.5 text-xs font-semibold text-forest hover:bg-sand disabled:opacity-40"
                                        >
                                          +5
                                        </button>
                                        <button
                                          type="button"
                                          disabled={isSaving || isOut}
                                          onClick={() =>
                                            handleQuickStockChange(
                                              product.name,
                                              v,
                                              0
                                            )
                                          }
                                          className="min-h-11 rounded-md border border-control bg-surface px-2.5 text-xs font-semibold text-chili-hover hover:bg-sand disabled:opacity-40"
                                        >
                                          Habis
                                        </button>
                                      </div>
                                    </td>
                                    <td className="py-3 pl-2.5 align-top text-right">
                                      <div className="inline-flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          disabled={
                                            !variantDrafts[v.id] || isSaving
                                          }
                                          onClick={() =>
                                            handleSaveVariant(product.name, v)
                                          }
                                          className="min-h-11 rounded-md bg-ink px-3 text-xs font-semibold text-canvas hover:opacity-90 disabled:opacity-35"
                                        >
                                          Simpan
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
                                            requestDeleteVariant(product, v)
                                          }
                                          className="min-h-11 rounded-md border border-control bg-surface px-2.5 text-xs font-semibold text-chili-hover hover:bg-[var(--tint-chili-soft)] disabled:opacity-35"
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

                        <div className="mt-4 border-t border-subtle pt-3.5">
                          {isAddingVariant ? (
                            <form
                              onSubmit={(e) => handleCreateVariant(e, product)}
                              className="rounded-xl border border-subtle bg-canvas p-4 space-y-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-ink">
                                  Tambah Ukuran Baru untuk {product.name}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAddingVariantForProductId("")
                                  }
                                  className="text-xs font-semibold text-muted hover:text-ink"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm text-ink"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm tabular-nums"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm tabular-nums"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm tabular-nums"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm tabular-nums"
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
                                    className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm font-semibold tabular-nums"
                                  />
                                </div>
                              </div>

                              <div className="flex flex-wrap justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={creatingVariant}
                                  onClick={() =>
                                    setAddingVariantForProductId("")
                                  }
                                  className="min-h-10 rounded-full border border-control bg-surface px-4 text-xs font-semibold text-ink hover:bg-sand"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  disabled={creatingVariant}
                                  className="min-h-10 rounded-full bg-forest px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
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
                              onClick={() => openAddVariantForm(product)}
                              className="min-h-10 inline-flex items-center gap-1.5 rounded-full border border-control bg-canvas px-4 text-xs font-semibold text-ink hover:bg-sand"
                            >
                              <span aria-hidden="true">+</span>
                              <span>Tambah Ukuran untuk {product.name}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })()}

        {activeNav === "reports" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <section className="lg:col-span-7 space-y-5 rounded-2xl border border-subtle bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-semibold text-ink">
                  Rekap Penjualan &amp; Keuangan
                </h1>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "hari", label: "24 Jam" },
                    { id: "minggu", label: "7 Hari" },
                    { id: "bulan", label: "30 Hari" },
                    { id: "semua", label: "Semua" },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setReportRange(r.id);
                        setReportNow(Date.now());
                      }}
                      className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        reportRange === r.id
                          ? "border-ink bg-ink text-canvas"
                          : "border-subtle bg-canvas text-ink hover:bg-sand"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Pesanan Selesai (Masuk Omzet)
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-ink tabular-nums">
                    {summary.completedOrdersCount} pesanan
                  </dd>
                  <p className="mt-1 text-xs text-muted tabular-nums">
                    Pending: {summary.pendingOrdersCount} | Diproses:{" "}
                    {summary.processingOrdersCount} | Batal:{" "}
                    {summary.canceledOrdersCount}
                  </p>
                </div>
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Total Nilai Masuk (Pesanan Selesai)
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-ink tabular-nums">
                    {formatRupiah(summary.grossRevenue)}
                  </dd>
                </div>
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Setoran Harga Dasar ke Cimoring
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-forest tabular-nums">
                    {formatRupiah(summary.totalBaseDueToCimoring)}
                  </dd>
                </div>
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Total Ujrah Kotor Kelompok
                  </dt>
                  <dd className="mt-1 text-2xl font-bold text-chili-hover tabular-nums">
                    {formatRupiah(summary.totalUjrahGross)}
                  </dd>
                </div>
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Dana Packing Aman Terkumpul
                  </dt>
                  <dd className="mt-1 text-xl font-bold text-ink tabular-nums">
                    {formatRupiah(summary.totalPackingCollected)}
                  </dd>
                </div>
                <div className="rounded-xl border border-subtle bg-canvas p-4">
                  <dt className="text-xs text-muted">
                    Estimasi Sisihan Infak 2,5% Ujrah
                  </dt>
                  <dd className="mt-1 text-xl font-bold text-ink tabular-nums">
                    {formatRupiah(Math.round(summary.totalUjrahGross * 0.025))}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-subtle pt-4">
                <p className="text-xs text-muted">
                  Unduh CSV untuk cadangan laporan bulanan di Excel dan Google
                  Drive Cimoring.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="min-h-11 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:opacity-95"
                >
                  Export Laporan CSV
                </button>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-subtle bg-surface p-6">
              <h2 className="font-display text-xl font-bold text-ink">
                Pengaturan Data Mitra &amp; Toko
              </h2>
              <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="set-wa"
                    className="block text-sm font-semibold text-ink"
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
                    className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="set-bank"
                    className="block text-sm font-semibold text-ink"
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
                    className="mt-1 w-full rounded-md border border-control bg-canvas p-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="set-pirt"
                      className="block text-sm font-semibold text-ink"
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
                      className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="set-halal"
                      className="block text-sm font-semibold text-ink"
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
                      className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="set-packing"
                    className="block text-sm font-semibold text-ink"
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
                    className="mt-1 min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-sm tabular-nums"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="min-h-11 w-full rounded-full bg-chili px-5 text-sm font-semibold text-white hover:bg-chili-hover disabled:opacity-60"
                >
                  {savingSettings ? "Menyimpan..." : "Simpan Pengaturan Toko"}
                </button>
              </form>

              <div className="mt-6 border-t border-subtle pt-5 space-y-3">
                <h3 className="text-sm font-semibold text-ink">
                  Gambar QRIS Resmi CimoFood
                </h3>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-subtle bg-canvas p-3">
                  <div className="rounded-lg bg-white p-1.5 border border-subtle">
                    <img
                      src={settings?.qris_image_url || DEFAULT_QRIS_IMAGE_URL}
                      alt="QRIS Resmi TOKO ANDREAS CimoFood"
                      width="96"
                      height="128"
                      className="h-28 w-24 object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-40 space-y-1.5">
                    <p className="text-xs font-medium text-ink">
                      {hasCustomQris
                        ? "QRIS kustom aktif & tampil di halaman pembeli."
                        : "QRIS Default (TOKO ANDREAS) aktif & tampil di halaman pembeli."}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <a
                        href={settings?.qris_image_url || DEFAULT_QRIS_IMAGE_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                      >
                        Lihat Penuh
                      </a>
                      {hasCustomQris && (
                        <button
                          type="button"
                          onClick={handleRemoveQris}
                          disabled={uploadingQris}
                          className="text-xs font-semibold text-chili-hover underline-offset-2 hover:underline disabled:opacity-60"
                        >
                          Kembalikan ke QRIS Default
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="upload-qris-input" className="sr-only">
                    Upload file gambar QRIS toko
                  </label>
                  <input
                    ref={qrisInputRef}
                    id="upload-qris-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setQrisFile(e.target.files?.[0] || null)}
                    className="block w-full rounded-md border border-control bg-canvas p-2 text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={handleUploadQris}
                    disabled={uploadingQris || !qrisFile}
                    className="min-h-10 w-full rounded-full border border-control bg-sand px-4 text-xs font-semibold text-ink hover:border-ink disabled:opacity-60"
                  >
                    {uploadingQris
                      ? "Mengunggah QRIS..."
                      : "Ganti Gambar QRIS Toko"}
                  </button>
                </div>
              </div>

              {backendStatus && (
                <div className="mt-6 border-t border-subtle pt-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-ink">
                    Status Integrasi Backend
                  </h3>
                  <dl className="space-y-2 rounded-xl border border-subtle bg-canvas p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">Koneksi Supabase Env</dt>
                      <dd
                        className={`font-semibold ${
                          backendStatus.supabaseConfigured
                            ? "text-forest"
                            : "text-amber-ink"
                        }`}
                      >
                        {backendStatus.supabaseConfigured
                          ? "Tersambung"
                          : "Mode Preview Lokal"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">Tabel Database</dt>
                      <dd
                        className={`font-semibold ${
                          backendStatus.tablesReady
                            ? "text-forest"
                            : "text-muted"
                        }`}
                      >
                        {backendStatus.tablesReady
                          ? "Siap"
                          : "Menunggu SQL Run"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">Storage Buckets</dt>
                      <dd
                        className={`font-semibold ${
                          backendStatus.bucketsReady
                            ? "text-forest"
                            : "text-muted"
                        }`}
                      >
                        {backendStatus.bucketsReady
                          ? "Aktif (2 Bucket)"
                          : `Belum (${backendStatus.missingBuckets.join(", ")})`}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">Whitelist ADMIN_EMAILS</dt>
                      <dd
                        className={`font-semibold ${
                          backendStatus.adminWhitelistConfigured
                            ? "text-forest"
                            : "text-amber-ink"
                        }`}
                      >
                        {backendStatus.adminWhitelistConfigured
                          ? `Aktif (${backendStatus.adminEmailCount} email)`
                          : "Belum diisi"}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">Metode Pembayaran</dt>
                      <dd className="font-semibold text-forest">
                        Web Checkout &amp; QRIS TOKO ANDREAS
                      </dd>
                    </div>
                  </dl>
                  {backendStatus.error && (
                    <p className="text-xs text-chili-hover">
                      Info DB: {backendStatus.error}
                    </p>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {selectedOrder && (() => {
        const isUnpaid = isUnpaidOrderStatus(selectedOrder.status);
        const isVerifying = selectedOrder.status === "verifikasi_bayar";
        const isPacking =
          selectedOrder.status === "dikemas" ||
          selectedOrder.status === "dibayar";
        const isShipped = selectedOrder.status === "dikirim";
        const isHistory =
          selectedOrder.status === "selesai" ||
          selectedOrder.status === "dibatalkan";
        const isOutOfTown = selectedOrder.courier === "Luar Kota via Shopee";
        const isCodCash = selectedOrder.payment_method === "cod_tunai";
        const hasPackingPhoto = Boolean(selectedOrder.packing_proof_signed_url);
        const hasPaymentPhoto = Boolean(selectedOrder.payment_proof_signed_url);
        const waShareUrl = `https://wa.me/${normalizeWhatsapp(
          selectedOrder.customer_whatsapp
        )}?text=${encodeURIComponent(
          `Halo ${selectedOrder.customer_name}, update pesanan CimoFood ${selectedOrder.order_code} (${getCourierLabel(
            selectedOrder.courier
          )}): total ${formatRupiah(
            Number(selectedOrder.subtotal_sell) +
              Number(selectedOrder.packing_fee) +
              Number(editShipping || 0)
          )}.${editTracking ? ` Nomor resi: ${editTracking}.` : ""}`
        )}`;

        const stageSubtitle = isUnpaid
          ? "Tahap 1: Menunggu Pembayaran QRIS (24 Jam)"
          : isVerifying
          ? "Tahap 2: Verifikasi Bukti Pembayaran QRIS"
          : isPacking
          ? "Tahap 3: Pengemasan 4 Lapis & Foto Bukti Packing"
          : isShipped
          ? "Tahap 4: Pengiriman & Penyelesaian Pesanan"
          : selectedOrder.status === "selesai"
          ? "Arsip Riwayat: Pesanan Selesai"
          : "Arsip Riwayat: Pesanan Dibatalkan";

        return (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-[#121110]/60 backdrop-blur-[1px]"
              onClick={() => setSelectedOrder(null)}
              aria-hidden="true"
            />
            <aside
              ref={modalRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label={`Detail pesanan ${selectedOrder.order_code}`}
              className="relative z-10 flex h-full w-full max-w-lg flex-col space-y-5 overflow-y-auto border-l border-subtle bg-surface p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-subtle pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-forest">
                    {stageSubtitle}
                  </p>
                  <h2 className="mt-0.5 font-display text-2xl font-semibold text-ink tabular-nums">
                    {selectedOrder.order_code}
                  </h2>
                  <p className="text-sm text-muted tabular-nums">
                    {selectedOrder.customer_name} ({selectedOrder.customer_whatsapp})
                  </p>
                  {(selectedOrder.customer_account_email || selectedOrder.user_id) && (
                    <p className="mt-1 inline-flex items-center rounded-full border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--tint-forest-ink)]">
                      Akun terdaftar:{" "}
                      {selectedOrder.customer_account_email || "Terhubung"}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="min-h-10 shrink-0 rounded-full border border-subtle px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-sand"
                >
                  Tutup
                </button>
              </div>

              {drawerFeedback && (
                <div
                  role="status"
                  className="rounded-lg border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] p-3 text-xs font-medium text-[var(--tint-forest-ink)]"
                >
                  {drawerFeedback}
                </div>
              )}
              {drawerError && (
                <div
                  role="alert"
                  className="rounded-lg border border-chili/50 bg-[var(--tint-chili-soft)] p-3 text-xs font-medium text-chili-hover"
                >
                  {drawerError}
                </div>
              )}

              <div className="rounded-xl border border-subtle bg-canvas p-4 text-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${getOrderToneBadgeClass(
                      ORDER_STATUS_META[selectedOrder.status]?.tone
                    )}`}
                  >
                    {ORDER_STATUS_META[selectedOrder.status]?.label ||
                      selectedOrder.status}
                  </span>
                  <span className="rounded border border-subtle bg-surface px-2 py-0.5 text-xs font-semibold text-forest">
                    {getPaymentMethodLabel(selectedOrder.payment_method)}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-muted">
                  <p>
                    <strong className="text-ink">Pengantaran:</strong>{" "}
                    {getCourierLabel(selectedOrder.courier)}
                  </p>
                  <p>
                    <strong className="text-ink">Alamat / Titik COD:</strong>{" "}
                    {selectedOrder.shipping_address}
                  </p>
                  {selectedOrder.notes && (
                    <p>
                      <strong className="text-ink">Catatan:</strong>{" "}
                      {selectedOrder.notes}
                    </p>
                  )}
                  {selectedOrder.referral_code && (
                    <p>
                      <strong className="text-ink">Kode Reseller:</strong>{" "}
                      {selectedOrder.referral_code}
                    </p>
                  )}
                </div>

                <div className="border-t border-subtle pt-2 space-y-1 text-xs">
                  {(selectedOrder.items || []).map((it, idx) => (
                    <div
                      key={it.id || idx}
                      className="flex justify-between gap-2 text-ink"
                    >
                      <span>
                        {it.product_name} ({it.size_label}) x{it.quantity}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatRupiah(it.unit_sell_price * it.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between gap-2 border-t border-subtle pt-1.5 text-sm font-bold text-ink tabular-nums">
                    <span>Total Tagihan</span>
                    <span>{formatRupiah(selectedOrder.total_amount)}</span>
                  </div>
                </div>
              </div>

              {isUnpaid && (
                <div className="space-y-4">
                  {!isCodCash && (
                    <OrderCountdown
                      expiresAt={selectedOrder.payment_expires_at}
                      createdAt={selectedOrder.created_at}
                    />
                  )}

                  <div className="rounded-xl border border-amber-bg/50 bg-sand p-4 space-y-3">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        Pembeli Belum Mengunggah Bukti Bayar QRIS
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        Pesanan akan otomatis pindah ke tab{" "}
                        <strong className="text-ink">Cek Bukti Bayar</strong>{" "}
                        begitu pembeli mengunggah foto QRIS, atau otomatis batal
                        jika melewati 24 jam.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("dikemas")}
                        className="min-h-10 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                      >
                        Konfirmasi Lunas &amp; Kemas
                      </button>
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("dibatalkan")}
                        className="min-h-10 rounded-full border border-chili bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-surface disabled:opacity-60"
                      >
                        Batalkan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {isVerifying && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink">
                        Bukti Pembayaran QRIS Pembeli
                      </h3>
                      <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-bold text-ink tabular-nums">
                        Cocokkan: {formatRupiah(selectedOrder.total_amount)}
                      </span>
                    </div>

                    {hasPaymentPhoto ? (
                      <div className="overflow-hidden rounded-xl border border-forest/50 bg-canvas p-2 space-y-2">
                        <img
                          src={selectedOrder.payment_proof_signed_url}
                          alt={`Bukti pembayaran ${selectedOrder.order_code}`}
                          width="480"
                          height="360"
                          className="max-h-72 w-full rounded-lg object-contain"
                        />
                        <div className="flex justify-end px-1">
                          <a
                            href={selectedOrder.payment_proof_signed_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                          >
                            Buka Foto Penuh
                          </a>
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-amber-bg/50 bg-sand p-3 text-xs text-amber-ink">
                        File bukti pembayaran belum terbaca. Minta pembeli
                        mengunggah ulang bukti QRIS.
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-ink bg-sand p-4 space-y-2.5">
                    <p className="text-xs font-bold text-ink">
                      Keputusan Verifikasi Pembayaran
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Jika nominal QRIS sudah masuk sesuai tagihan, setujui agar
                      pesanan berpindah ke tab{" "}
                      <strong className="text-ink">Perlu Dikemas</strong> untuk
                      proses packing 4 lapis.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("dikemas")}
                        className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                      >
                        Setujui Bukti &amp; Mulai Kemas
                      </button>
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("menunggu_pembayaran")}
                        className="min-h-11 rounded-full border border-control bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-60"
                      >
                        Minta Upload Ulang
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={savingOrder}
                      onClick={() => persistOrderUpdate("dibatalkan")}
                      className="min-h-10 w-full rounded-full border border-chili bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-surface disabled:opacity-60"
                    >
                      Tolak &amp; Batalkan Pesanan
                    </button>
                  </div>
                </div>
              )}

              {isPacking && (
                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink">
                        Foto Bukti Packing Aman 4 Lapis (Wajib Sebelum Dikirim)
                      </h3>
                      {hasPackingPhoto && (
                        <button
                          type="button"
                          onClick={handleRemovePackingProof}
                          disabled={uploadingPacking}
                          className="text-xs font-semibold text-chili-hover underline-offset-2 hover:underline disabled:opacity-60"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>

                    {hasPackingPhoto ? (
                      <div className="overflow-hidden rounded-xl border border-forest/50 bg-canvas p-2">
                        <img
                          src={selectedOrder.packing_proof_signed_url}
                          alt={`Foto packing ${selectedOrder.order_code}`}
                          width="480"
                          height="360"
                          className="max-h-60 w-full rounded-lg object-contain"
                        />
                      </div>
                    ) : (
                      <div
                        role="alert"
                        className="rounded-xl border border-amber-bg/50 bg-sand p-3.5 text-xs leading-relaxed text-ink"
                      >
                        <strong>Belum ada foto bukti packing.</strong> Unggah
                        foto paket 4 lapis (JPG, PNG, WebP, maks. 2 MB) agar
                        tombol <strong>Tandai Pesanan Dikirim</strong> aktif dan
                        pembeli bisa melihat foto paketnya.
                      </div>
                    )}

                    <div className="space-y-2">
                      <label htmlFor="upload-packing-input" className="sr-only">
                        Upload foto bukti packing pesanan
                      </label>
                      <input
                        ref={packingInputRef}
                        id="upload-packing-input"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          setPackingFile(e.target.files?.[0] || null)
                        }
                        className="block w-full rounded-md border border-control bg-canvas p-2 text-xs text-ink"
                      />
                      <button
                        type="button"
                        onClick={handleUploadPackingProof}
                        disabled={uploadingPacking || !packingFile}
                        className="min-h-10 w-full rounded-full border border-control bg-sand px-4 text-xs font-semibold text-ink hover:border-ink disabled:opacity-60"
                      >
                        {uploadingPacking
                          ? "Mengunggah Foto Packing..."
                          : hasPackingPhoto
                          ? "Ganti Foto Bukti Packing"
                          : "Unggah Foto Bukti Packing 4 Lapis"}
                      </button>
                    </div>
                  </div>

                  {isOutOfTown && (
                    <div className="grid gap-3 rounded-xl border border-subtle bg-canvas p-3.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="packing-tracking"
                          className="block text-xs font-semibold text-ink"
                        >
                          Nomor Resi Shopee
                        </label>
                        <input
                          id="packing-tracking"
                          type="text"
                          value={editTracking}
                          onChange={(e) => setEditTracking(e.target.value)}
                          placeholder="Isi resi pengiriman Shopee"
                          className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="packing-shipping"
                          className="block text-xs font-semibold text-ink"
                        >
                          Ongkir Shopee (Rp)
                        </label>
                        <input
                          id="packing-shipping"
                          type="number"
                          min="0"
                          value={editShipping}
                          onChange={(e) => setEditShipping(e.target.value)}
                          className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-2.5 text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-forest bg-sand p-4 space-y-2.5">
                    <p className="text-xs font-bold text-ink">
                      {hasPackingPhoto
                        ? "Foto bukti packing 4 lapis siap. Pesanan boleh dikirim."
                        : "Unggah foto bukti packing di atas dulu sebelum mengirim."}
                    </p>
                    {isCodCash && (
                      <p className="text-xs text-muted tabular-nums">
                        Pengingat COD Tunai: tagih{" "}
                        <strong className="text-ink">
                          {formatRupiah(selectedOrder.total_amount)}
                        </strong>{" "}
                        saat paket diterima pembeli.
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={savingOrder || !hasPackingPhoto}
                        onClick={() => persistOrderUpdate("dikirim")}
                        className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45"
                      >
                        {hasPackingPhoto
                          ? "Tandai Pesanan Dikirim"
                          : "Terkunci: Upload Foto Packing Dulu"}
                      </button>
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("dibatalkan")}
                        className="min-h-11 rounded-full border border-chili bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-surface disabled:opacity-60"
                      >
                        Batalkan
                      </button>
                    </div>
                  </div>

                  {hasPaymentPhoto && (
                    <details className="rounded-xl border border-subtle bg-canvas p-3">
                      <summary className="text-xs font-semibold text-forest">
                        Lihat Arsip Bukti Bayar QRIS (Sudah Diverifikasi)
                      </summary>
                      <div className="mt-2.5">
                        <img
                          src={selectedOrder.payment_proof_signed_url}
                          alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                          width="480"
                          height="360"
                          className="max-h-52 w-full rounded-lg bg-surface object-contain"
                        />
                      </div>
                    </details>
                  )}
                </div>
              )}

              {isShipped && (
                <div className="space-y-4">
                  {hasPackingPhoto && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-ink">
                          Foto Bukti Packing 4 Lapis (Terkirim)
                        </h3>
                        <a
                          href={selectedOrder.packing_proof_signed_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-forest underline-offset-2 hover:underline"
                        >
                          Lihat Penuh
                        </a>
                      </div>
                      <div className="overflow-hidden rounded-xl border border-forest/40 bg-canvas p-2">
                        <img
                          src={selectedOrder.packing_proof_signed_url}
                          alt={`Foto packing ${selectedOrder.order_code}`}
                          width="480"
                          height="360"
                          className="max-h-56 w-full rounded-lg object-contain"
                        />
                      </div>
                    </div>
                  )}

                  {isOutOfTown && (
                    <div className="rounded-xl border border-subtle bg-canvas p-3.5 space-y-2">
                      <label
                        htmlFor="shipped-tracking"
                        className="block text-xs font-semibold text-ink"
                      >
                        Nomor Resi Pengiriman Shopee
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="shipped-tracking"
                          type="text"
                          value={editTracking}
                          onChange={(e) => setEditTracking(e.target.value)}
                          placeholder="Masukkan / perbarui nomor resi"
                          className="min-h-10 flex-1 rounded-md border border-control bg-surface px-3 text-sm"
                        />
                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() => persistOrderUpdate("dikirim")}
                          className="min-h-10 rounded-md bg-ink px-3.5 text-xs font-semibold text-canvas hover:opacity-90 disabled:opacity-50"
                        >
                          Simpan Resi
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-forest bg-sand p-4 space-y-2.5">
                    <p className="text-xs font-bold text-ink">
                      Paket Sudah Diterima Pembeli?
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      Pembeli juga bisa menekan tombol Pesanan Diterima di Cek
                      Pesanan. Admin dapat menandai selesai di sini jika paket
                      COD/Shopee sudah tuntas.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("selesai")}
                        className="min-h-11 flex-1 rounded-full bg-forest px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                      >
                        Tandai Selesai (Masuk Omzet)
                      </button>
                      <button
                        type="button"
                        disabled={savingOrder}
                        onClick={() => persistOrderUpdate("dibatalkan")}
                        className="min-h-11 rounded-full border border-chili bg-canvas px-4 text-xs font-semibold text-chili-hover hover:bg-surface disabled:opacity-60"
                      >
                        Batalkan
                      </button>
                    </div>
                  </div>

                  {hasPaymentPhoto && (
                    <details className="rounded-xl border border-subtle bg-canvas p-3">
                      <summary className="text-xs font-semibold text-forest">
                        Lihat Arsip Bukti Bayar QRIS
                      </summary>
                      <div className="mt-2.5">
                        <img
                          src={selectedOrder.payment_proof_signed_url}
                          alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                          width="480"
                          height="360"
                          className="max-h-52 w-full rounded-lg bg-surface object-contain"
                        />
                      </div>
                    </details>
                  )}
                </div>
              )}

              {isHistory && (
                <div className="space-y-4">
                  <div
                    className={`rounded-xl border p-4 text-xs leading-relaxed ${
                      selectedOrder.status === "selesai"
                        ? "border-forest/50 bg-[var(--tint-forest-soft)] text-ink"
                        : "border-chili/45 bg-[var(--tint-chili-soft)] text-ink"
                    }`}
                  >
                    <p className="font-bold">
                      {selectedOrder.status === "selesai"
                        ? "Pesanan Selesai (Masuk Rekap Omzet)"
                        : "Pesanan Dibatalkan (Stok Dikembalikan)"}
                    </p>
                    <p className="mt-1 text-muted">
                      {selectedOrder.status === "selesai"
                        ? "Transaksi ini sudah tuntas dan tercatat dalam laporan penjualan CimoFood."
                        : selectedOrder.cancel_reason ||
                          "Pesanan dibatalkan dan stok varian produk sudah otomatis kembali."}
                    </p>
                    {selectedOrder.tracking_number && (
                      <p className="mt-1.5 font-semibold text-ink tabular-nums">
                        Nomor Resi: {selectedOrder.tracking_number}
                      </p>
                    )}
                  </div>

                  {(hasPaymentPhoto || hasPackingPhoto) && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-[0.04em] text-muted">
                        Arsip Dokumentasi Pesanan
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {hasPaymentPhoto && (
                          <div className="rounded-xl border border-subtle bg-canvas p-2.5 space-y-1.5">
                            <p className="text-[11px] font-semibold text-ink">
                              Bukti Bayar QRIS
                            </p>
                            <a
                              href={selectedOrder.payment_proof_signed_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={selectedOrder.payment_proof_signed_url}
                                alt={`Arsip bukti bayar ${selectedOrder.order_code}`}
                                width="320"
                                height="240"
                                className="h-36 w-full rounded-lg bg-surface object-contain"
                              />
                            </a>
                          </div>
                        )}
                        {hasPackingPhoto && (
                          <div className="rounded-xl border border-subtle bg-canvas p-2.5 space-y-1.5">
                            <p className="text-[11px] font-semibold text-ink">
                              Foto Packing 4 Lapis
                            </p>
                            <a
                              href={selectedOrder.packing_proof_signed_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={selectedOrder.packing_proof_signed_url}
                                alt={`Arsip packing ${selectedOrder.order_code}`}
                                width="320"
                                height="240"
                                className="h-36 w-full rounded-lg bg-surface object-contain"
                              />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-subtle pt-4">
                <a
                  href={waShareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-11 flex-1 inline-flex items-center justify-center rounded-full border border-forest bg-surface px-4 text-xs font-semibold text-forest hover:bg-sand"
                >
                  Hubungi Pembeli via WhatsApp
                </a>
              </div>

              <details className="rounded-xl border border-subtle bg-canvas p-3.5">
                <summary className="text-xs font-semibold text-muted hover:text-ink">
                  Opsi Lanjutan: Edit Alamat, Ongkir, Resi, atau Koreksi Status
                </summary>
                <form
                  onSubmit={handleSaveOrder}
                  className="mt-4 space-y-3.5 border-t border-subtle pt-3.5"
                >
                  <div>
                    <label
                      htmlFor="edit-address"
                      className="block text-xs font-semibold text-ink"
                    >
                      Alamat / Titik COD
                    </label>
                    <textarea
                      id="edit-address"
                      rows={2}
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      className="mt-1 w-full rounded-md border border-control bg-surface p-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-notes"
                      className="block text-xs font-semibold text-ink"
                    >
                      Catatan Pesanan
                    </label>
                    <input
                      id="edit-notes"
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Catatan tambahan COD / pesanan Shopee"
                      className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-3 text-sm"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="edit-shipping"
                        className="block text-xs font-semibold text-ink"
                      >
                        Ongkos Kirim (Rp)
                      </label>
                      <input
                        id="edit-shipping"
                        type="number"
                        min="0"
                        value={editShipping}
                        onChange={(e) => setEditShipping(e.target.value)}
                        className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-3 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-tracking"
                        className="block text-xs font-semibold text-ink"
                      >
                        Nomor Resi
                      </label>
                      <input
                        id="edit-tracking"
                        type="text"
                        value={editTracking}
                        onChange={(e) => setEditTracking(e.target.value)}
                        placeholder="Opsional untuk COD"
                        className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="edit-status"
                      className="block text-xs font-semibold text-ink"
                    >
                      Koreksi Status Pesanan
                    </label>
                    <select
                      id="edit-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="mt-1 min-h-10 w-full rounded-md border border-control bg-surface px-3 text-sm"
                    >
                      {!ADMIN_ORDER_STATUS_OPTIONS.includes(editStatus) &&
                        ORDER_STATUS_META[editStatus] && (
                          <option value={editStatus}>
                            {ORDER_STATUS_META[editStatus].label}
                          </option>
                        )}
                      {ADMIN_ORDER_STATUS_OPTIONS.map((key) => {
                        const needsPacking =
                          key === "dikirim" && !hasPackingPhoto;
                        return (
                          <option key={key} value={key} disabled={needsPacking}>
                            {ORDER_STATUS_META[key]?.label || key}
                            {needsPacking ? " (Upload Foto Packing Dulu)" : ""}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={savingOrder}
                    className="min-h-11 w-full rounded-full bg-ink px-5 text-xs font-semibold text-canvas hover:opacity-90 disabled:opacity-60"
                  >
                    {savingOrder ? "Menyimpan..." : "Simpan Perubahan Manual"}
                  </button>
                </form>
              </details>
            </aside>
          </div>
        );
      })()}
      <AdminProductDrawer
        open={productDrawer.open}
        drawerKey={productDrawer.key}
        product={productDrawer.product}
        onClose={() => setProductDrawer((prev) => ({ ...prev, open: false }))}
        onSaved={handleProductSaved}
      />

      <AdminConfirmDialog
        dialog={confirmDialog}
        busy={deletingTarget}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
