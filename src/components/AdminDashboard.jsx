"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutGroup, motion } from "motion/react";
import { toast } from "sonner";
import {
  DEFAULT_QRIS_IMAGE_URL,
  ORDER_STATUS_META,
  isUnpaidOrderStatus,
} from "@/lib/constants";
import { calculateSalesSummary, ordersToCsv } from "@/lib/pricing";
import { SPRING } from "@/lib/motion-tokens";
import { broadcastOrderUpdate } from "@/lib/recent-orders";
import {
  AdminConfirmDialog,
  AdminProductDrawer,
} from "./AdminProductDrawer";
import { ThemeToggle } from "./ThemeToggle";
import { AdminOrdersTab } from "./admin/AdminOrdersTab";
import { AdminOrderDrawer } from "./admin/AdminOrderDrawer";
import { AdminStockTab } from "./admin/AdminStockTab";
import { AdminReportsTab } from "./admin/AdminReportsTab";

const ADMIN_NAV_TABS = [
  { id: "orders", label: "Antrean Pesanan" },
  { id: "stock", label: "Produk & Stok" },
  { id: "reports", label: "Rekap & Pengaturan" },
];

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
  const [orderSearch, setOrderSearch] = useState("");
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

  const [reportRange, setReportRange] = useState("semua");
  const [reportNow, setReportNow] = useState(0);
  const [savingSettings, setSavingSettings] = useState(false);

  const [qrisFile, setQrisFile] = useState(null);
  const [uploadingQris, setUploadingQris] = useState(false);
  const [packingFile, setPackingFile] = useState(null);
  const [uploadingPacking, setUploadingPacking] = useState(false);
  const [drawerFeedback, setDrawerFeedback] = useState("");
  const [drawerError, setDrawerError] = useState("");

  const qrisInputRef = useRef(null);
  const packingInputRef = useRef(null);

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
      broadcastOrderUpdate({
        orderCode: updated.order_code,
        status: updated.status,
        hasPackingProof: Boolean(updated.packing_proof_signed_url),
      });
      if (wasCanceled !== willCancel) {
        await refreshProductsStock();
      }
      const label =
        ORDER_STATUS_META[updated.status]?.shortLabel || updated.status;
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
      broadcastOrderUpdate({
        orderCode: updated.order_code,
        status: updated.status,
        hasPackingProof: Boolean(updated.packing_proof_signed_url),
      });
      if (wasCanceled !== willCancel) {
        await refreshProductsStock();
      }
      const label =
        ORDER_STATUS_META[updated.status]?.shortLabel || updated.status;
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
      broadcastOrderUpdate({
        orderCode: data.order.order_code,
        status: data.order.status,
        hasPackingProof: Boolean(
          data.order.packing_proof_signed_url || data.order.packing_proof_url
        ),
      });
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

  const urgentOrderCount = orderCounts.verifikasi + orderCounts.dikemas;

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter === "belum_bayar" && !isUnpaidOrderStatus(o.status)) {
        return false;
      }
      if (orderFilter === "verifikasi" && o.status !== "verifikasi_bayar") {
        return false;
      }
      if (
        orderFilter === "dikemas" &&
        o.status !== "dikemas" &&
        o.status !== "dibayar"
      ) {
        return false;
      }
      if (orderFilter === "dikirim" && o.status !== "dikirim") {
        return false;
      }
      if (orderFilter === "riwayat") {
        if (!["selesai", "dibatalkan"].includes(o.status)) return false;
        if (historyFilter === "selesai" && o.status !== "selesai") return false;
        if (historyFilter === "dibatalkan" && o.status !== "dibatalkan") {
          return false;
        }
      }
      if (!q) return true;
      const inCode = String(o.order_code || "").toLowerCase().includes(q);
      const inName = String(o.customer_name || "").toLowerCase().includes(q);
      const inWa = String(o.customer_whatsapp || "").toLowerCase().includes(q);
      const inTracking = String(o.tracking_number || "")
        .toLowerCase()
        .includes(q);
      const inItems = (o.items || []).some((it) =>
        String(it.product_name || "").toLowerCase().includes(q)
      );
      return inCode || inName || inWa || inTracking || inItems;
    });
  }, [orders, orderFilter, historyFilter, orderSearch]);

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
      <header className="sticky top-0 z-30 border-b border-subtle bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 md:flex-nowrap md:py-3">
          <div className="order-1 flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="font-display text-xl font-bold tracking-tight text-ink transition-opacity hover:opacity-85"
            >
              CimoFood
            </Link>
            <span className="rounded-md border border-subtle bg-sand px-2 py-0.5 text-[11px] font-semibold text-muted">
              Admin
            </span>
            {adminEmail && (
              <span className="hidden max-w-[210px] truncate text-xs text-muted xl:inline">
                {adminEmail}
              </span>
            )}
          </div>

          <nav
            aria-label="Navigasi dasbor admin"
            className="order-3 -mx-4 flex w-[calc(100%+2rem)] items-center overflow-x-auto border-t border-subtle px-4 pt-2 pb-0.5 rail-scroll md:order-2 md:mx-0 md:flex md:w-auto md:overflow-visible md:border-t-0 md:p-0"
          >
            <LayoutGroup id="admin-main-nav">
              <div className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-sand/70 p-1">
                {ADMIN_NAV_TABS.map((tab) => {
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
                      aria-current={active ? "page" : undefined}
                      className={`relative min-h-9 inline-flex shrink-0 items-center gap-2 rounded-md px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13px] ${
                        active ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="admin-nav-pill"
                          transition={SPRING.selection}
                          className="absolute inset-0 rounded-md border border-subtle bg-surface"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                      {tab.id === "orders" && urgentOrderCount > 0 && (
                        <span
                          aria-label={`${urgentOrderCount} pesanan perlu tindakan`}
                          className="relative z-10 inline-flex min-w-5 items-center justify-center rounded-full bg-chili px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums"
                        >
                          {urgentOrderCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>
          </nav>

          <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-1.5 md:order-3">
            <ThemeToggle />
            <Link
              href="/"
              className="hidden sm:inline-flex min-h-10 items-center rounded-md px-2.5 text-xs font-medium text-muted transition-colors hover:bg-sand hover:text-ink"
            >
              Lihat Toko
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-10 rounded-md px-3 text-xs font-semibold text-chili-hover transition-colors hover:bg-sand"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6"
      >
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
            className="flex items-start justify-between gap-3 rounded-xl border border-[var(--tint-forest-border)] bg-[var(--tint-forest-soft)] px-4 py-3 text-sm font-medium text-[var(--tint-forest-ink)]"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback("")}
              aria-label="Tutup pemberitahuan"
              className="shrink-0 rounded px-1.5 text-xs font-semibold opacity-75 transition-opacity hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-chili/50 bg-[var(--tint-chili-soft)] px-4 py-3 text-sm font-medium text-chili-hover"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg("")}
              aria-label="Tutup pesan kesalahan"
              className="shrink-0 rounded px-1.5 text-xs font-semibold opacity-75 transition-opacity hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {activeNav === "orders" && (
          <AdminOrdersTab
            filteredOrders={filteredOrders}
            orderCounts={orderCounts}
            orderFilter={orderFilter}
            setOrderFilter={setOrderFilter}
            historyFilter={historyFilter}
            setHistoryFilter={setHistoryFilter}
            orderSearch={orderSearch}
            setOrderSearch={setOrderSearch}
            quickUpdatingId={quickUpdatingId}
            onQuickUpdateStatus={quickUpdateOrderStatus}
            onOpenOrderDrawer={openOrderDrawer}
          />
        )}

        {activeNav === "stock" && (
          <AdminStockTab
            products={products}
            filteredProducts={filteredProducts}
            productCounts={productCounts}
            productFilter={productFilter}
            setProductFilter={setProductFilter}
            productSearch={productSearch}
            setProductSearch={setProductSearch}
            variantDrafts={variantDrafts}
            setVariantDrafts={setVariantDrafts}
            savingVariantId={savingVariantId}
            addingVariantForProductId={addingVariantForProductId}
            setAddingVariantForProductId={setAddingVariantForProductId}
            newVariantDraft={newVariantDraft}
            setNewVariantDraft={setNewVariantDraft}
            creatingVariant={creatingVariant}
            onOpenCreateProductDrawer={openCreateProductDrawer}
            onOpenEditProductDrawer={openEditProductDrawer}
            onToggleProductActive={handleToggleProductActive}
            onRequestDeleteProduct={requestDeleteProduct}
            onQuickStockChange={handleQuickStockChange}
            onSaveVariant={handleSaveVariant}
            onRequestDeleteVariant={requestDeleteVariant}
            onOpenAddVariantForm={openAddVariantForm}
            onCreateVariant={handleCreateVariant}
          />
        )}

        {activeNav === "reports" && (
          <AdminReportsTab
            summary={summary}
            reportRange={reportRange}
            onSelectReportRange={(id) => {
              setReportRange(id);
              setReportNow(Date.now());
            }}
            onDownloadCsv={handleDownloadCsv}
            settings={settings}
            setSettings={setSettings}
            savingSettings={savingSettings}
            onSaveSettings={handleSaveSettings}
            hasCustomQris={hasCustomQris}
            qrisFile={qrisFile}
            setQrisFile={setQrisFile}
            qrisInputRef={qrisInputRef}
            uploadingQris={uploadingQris}
            onUploadQris={handleUploadQris}
            onRemoveQris={handleRemoveQris}
            backendStatus={backendStatus}
          />
        )}
      </main>

      <AdminOrderDrawer
        selectedOrder={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        drawerFeedback={drawerFeedback}
        drawerError={drawerError}
        savingOrder={savingOrder}
        editShipping={editShipping}
        setEditShipping={setEditShipping}
        editStatus={editStatus}
        setEditStatus={setEditStatus}
        editTracking={editTracking}
        setEditTracking={setEditTracking}
        editAddress={editAddress}
        setEditAddress={setEditAddress}
        editNotes={editNotes}
        setEditNotes={setEditNotes}
        onPersistOrderUpdate={persistOrderUpdate}
        onSaveOrder={handleSaveOrder}
        packingFile={packingFile}
        setPackingFile={setPackingFile}
        packingInputRef={packingInputRef}
        uploadingPacking={uploadingPacking}
        onUploadPackingProof={handleUploadPackingProof}
        onRemovePackingProof={handleRemovePackingProof}
      />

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
