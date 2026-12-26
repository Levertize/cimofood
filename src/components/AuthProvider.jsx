"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  NOTIFICATIONS_EVENT,
  clearLocalBuyerCaches,
  reconcileAccountOrderNotifications,
  seedDefaultWelcomeNotifications,
  subscribeOrderUpdateBroadcast,
  toOrderSummaryItem,
} from "@/lib/recent-orders";

const AuthContext = createContext(null);
const LIVE_SYNC_INTERVAL_MS = 8000;
const POSITIVE_TOAST_TYPES = new Set([
  "packing",
  "packing_proof",
  "shipping",
  "completed",
  "welcome",
]);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accountOrders, setAccountOrders] = useState([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [notifPulse, setNotifPulse] = useState(0);
  const [syncingNotifications, setSyncingNotifications] = useState(false);
  const activeSyncCountRef = useRef(0);

  const showOrderToasts = useCallback(
    (newNotifs) => {
      if (!Array.isArray(newNotifs) || newNotifs.length === 0) return;
      const visible = newNotifs.slice(0, 2);
      for (const notif of visible) {
        const useSuccess =
          POSITIVE_TOAST_TYPES.has(notif.type) ||
          notif.status === "selesai" ||
          notif.status === "dikirim";
        const targetHref = notif.href || "/cek-pesanan";
        const showToastFn = useSuccess ? toast.success : toast.info;
        showToastFn(notif.title, {
          description: notif.message || undefined,
          action: {
            label: "Lihat",
            onClick: () => {
              router.push(targetHref);
            },
          },
        });
      }
    },
    [router]
  );

  const refreshAccountOrders = useCallback(
    async (targetUser, options = {}) => {
      const activeUser = targetUser !== undefined ? targetUser : user;
      if (!activeUser?.id) {
        setAccountOrders([]);
        setOrdersLoaded(true);
        return { orders: [], notifications: [] };
      }

      const notifyOnChange = options.notifyOnChange !== false;
      const shouldToast = options.showToast !== false;

      activeSyncCountRef.current += 1;
      setSyncingNotifications(true);

      try {
        const res = await fetch("/api/orders/my", { cache: "no-store" });
        if (!res.ok) {
          if (res.status === 401) {
            setAccountOrders([]);
          }
          setOrdersLoaded(true);
          return { orders: [], notifications: [] };
        }
        const data = await res.json();
        const list = Array.isArray(data.orders) ? data.orders : [];
        setAccountOrders(list);
        setOrdersLoaded(true);

        const newNotifs = reconcileAccountOrderNotifications(
          activeUser.id,
          list,
          { notifyOnChange }
        );

        if (newNotifs.length > 0) {
          setNotifPulse((prev) => prev + 1);
          if (shouldToast) {
            showOrderToasts(newNotifs);
          }
        }

        return { orders: list, notifications: newNotifs };
      } catch {
        setOrdersLoaded(true);
        return { orders: [], notifications: [] };
      } finally {
        activeSyncCountRef.current = Math.max(
          0,
          activeSyncCountRef.current - 1
        );
        if (activeSyncCountRef.current === 0) {
          setSyncingNotifications(false);
        }
      }
    },
    [user, showOrderToasts]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setAccountOrders([]);
        setOrdersLoaded(true);
        return null;
      }
      const data = await res.json();
      const nextUser = data.user || null;
      setUser(nextUser);
      if (nextUser?.id) {
        seedDefaultWelcomeNotifications(nextUser);
        await refreshAccountOrders(nextUser, {
          notifyOnChange: true,
          showToast: true,
        });
      } else {
        setAccountOrders([]);
        setOrdersLoaded(true);
      }
      return nextUser;
    } catch {
      setUser(null);
      setAccountOrders([]);
      setOrdersLoaded(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshAccountOrders]);

  useEffect(() => {
    clearLocalBuyerCaches();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (cancelled) return;
        if (!res.ok) {
          setUser(null);
          setAccountOrders([]);
          setOrdersLoaded(true);
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        const nextUser = data.user || null;
        setUser(nextUser);

        if (nextUser?.id) {
          seedDefaultWelcomeNotifications(nextUser);
          const ordersRes = await fetch("/api/orders/my", {
            cache: "no-store",
          });
          if (cancelled) return;
          if (ordersRes.ok) {
            const ordersData = await ordersRes.json();
            if (cancelled) return;
            const list = Array.isArray(ordersData.orders)
              ? ordersData.orders
              : [];
            setAccountOrders(list);
            const created = reconcileAccountOrderNotifications(
              nextUser.id,
              list,
              { notifyOnChange: true }
            );
            if (!cancelled && created.length > 0) {
              setNotifPulse((prev) => prev + 1);
              showOrderToasts(created);
            }
          }
        }
        setOrdersLoaded(true);
      } catch {
        if (!cancelled) {
          setUser(null);
          setAccountOrders([]);
          setOrdersLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [showOrderToasts]);

  useEffect(() => {
    if (!user?.id) return undefined;
    const activeUserId = String(user.id).trim();
    const scopedNotifKey = `cimofood_order_notifications_v2_${activeUserId}`;

    function handleLocalNotificationEvent(event) {
      const detail = event?.detail;
      if (!detail?.addedUnread) return;
      if (detail.userId && detail.userId !== activeUserId) return;
      setNotifPulse((prev) => prev + 1);
    }

    function handleStorageNotification(event) {
      if (event.key !== scopedNotifKey || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (Array.isArray(parsed) && parsed.some((item) => !item?.read)) {
          setNotifPulse((prev) => prev + 1);
        }
      } catch {
        // Abaikan jika payload storage tidak valid
      }
    }

    window.addEventListener(NOTIFICATIONS_EVENT, handleLocalNotificationEvent);
    window.addEventListener("storage", handleStorageNotification);

    return () => {
      window.removeEventListener(
        NOTIFICATIONS_EVENT,
        handleLocalNotificationEvent
      );
      window.removeEventListener("storage", handleStorageNotification);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    let lastSyncAt = 0;

    async function runLiveSync(force = false) {
      if (cancelled) return;
      if (!force && document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!force && now - lastSyncAt < 400) return;
      lastSyncAt = now;

      await refreshAccountOrders(user, {
        notifyOnChange: true,
        showToast: true,
      });
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        runLiveSync(false);
      }
    }, LIVE_SYNC_INTERVAL_MS);

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        runLiveSync(false);
      }
    }

    function handleFocus() {
      runLiveSync(false);
    }

    function handleOnline() {
      runLiveSync(true);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);
    const unsubscribeBroadcast = subscribeOrderUpdateBroadcast(() => {
      runLiveSync(true);
    });

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      unsubscribeBroadcast();
    };
  }, [user, refreshAccountOrders]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Tetap bersihkan state lokal meskipun jaringan terputus
    }
    clearLocalBuyerCaches();
    setUser(null);
    setAccountOrders([]);
    setOrdersLoaded(true);
    toast.success("Kamu sudah keluar dari akun.");
  }, []);

  const accountOrderSummaries = useMemo(
    () => accountOrders.map(toOrderSummaryItem).filter(Boolean),
    [accountOrders]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      accountOrders,
      accountOrderSummaries,
      ordersLoaded,
      notifPulse,
      syncingNotifications,
      setUser,
      setAccountOrders,
      refreshUser,
      refreshAccountOrders,
      logout,
    }),
    [
      user,
      loading,
      accountOrders,
      accountOrderSummaries,
      ordersLoaded,
      notifPulse,
      syncingNotifications,
      refreshUser,
      refreshAccountOrders,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus dipanggil di dalam AuthProvider.");
  }
  return ctx;
}
