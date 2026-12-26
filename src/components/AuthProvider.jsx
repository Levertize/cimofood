"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import {
  clearLocalBuyerCaches,
  reconcileAccountOrderNotifications,
  toOrderSummaryItem,
} from "@/lib/recent-orders";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accountOrders, setAccountOrders] = useState([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  const refreshAccountOrders = useCallback(
    async (targetUser, options = {}) => {
      const activeUser = targetUser !== undefined ? targetUser : user;
      if (!activeUser?.id) {
        setAccountOrders([]);
        setOrdersLoaded(true);
        return { orders: [], notifications: [] };
      }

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
          { notifyOnChange: options.notifyOnChange !== false }
        );
        return { orders: list, notifications: newNotifs };
      } catch {
        setOrdersLoaded(true);
        return { orders: [], notifications: [] };
      }
    },
    [user]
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
        await refreshAccountOrders(nextUser, { notifyOnChange: true });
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
            reconcileAccountOrderNotifications(nextUser.id, list, {
              notifyOnChange: true,
            });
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
  }, []);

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
