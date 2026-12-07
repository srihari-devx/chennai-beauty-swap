import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_id: string | null;
  created_at: string;
}

export type BrowserPermissionState = NotificationPermission | "unsupported";

export function getNotificationTargetUrl(notif: Pick<Notification, "type" | "related_id">): string {
  if (notif.related_id) {
    return notif.type === "message"
      ? `/chats/${notif.related_id}`
      : `/product/${notif.related_id}`;
  }
  return notif.type === "message" ? "/chats" : "/";
}

export function formatBrowserNotificationContent(
  notif: Pick<Notification, "type" | "title" | "message" | "related_id">
): { title: string; body: string; url: string } {
  const url = getNotificationTargetUrl(notif);

  if (notif.type === "message") {
    const title = "You have a message in Swaptics";
    const rawTitle = (notif.title || "").trim();
    const rawMessage = (notif.message || "").trim();

    let body = "Click to open the message directly.";
    if (/^New message from\s+/i.test(rawTitle)) {
      const sender = rawTitle.replace(/^New message from\s+/i, "").trim();
      body = `${sender} sent you a message. Click to open the message directly.`;
    } else if (/click to open/i.test(rawMessage)) {
      body = rawMessage;
    } else if (rawMessage) {
      body = `${rawMessage} Click to open the message directly.`;
    }

    return { title, body, url };
  }

  return {
    title: notif.title || "Swaptics Update",
    body: notif.message || "",
    url,
  };
}

function getCurrentPermission(): BrowserPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission;
}

interface NotificationContextValue {
  notifications: Notification[];
  unreadCount: number;
  permissionState: BrowserPermissionState;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  requestPermission: () => Promise<BrowserPermissionState>;
  refetch: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue>({
  notifications: [],
  unreadCount: 0,
  permissionState: "unsupported",
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  requestPermission: async () => "unsupported",
  refetch: async () => {},
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [permissionState, setPermissionState] = useState<BrowserPermissionState>(getCurrentPermission);

  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const notifiedChatAtRef = useRef<Map<string, number>>(new Map());
  const sessionReadyAtRef = useRef<number>(Date.now());
  const initialLoadDoneRef = useRef<boolean>(false);

  const registerServiceWorker = useCallback(async (): Promise<ServiceWorkerRegistration | null> => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return null;
    }
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      swRegistrationRef.current = reg;
      return reg;
    } catch (err) {
      console.warn("Service worker registration skipped:", err);
      return null;
    }
  }, []);

  const showBrowserNotification = useCallback(
    async (notif: Notification) => {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (window.Notification.permission !== "granted") return;

      const { title, body, url } = formatBrowserNotificationContent(notif);
      const tag = notif.related_id ? `swaptics-chat-${notif.related_id}` : `swaptics-${notif.id}`;

      // 1. Prefer Service Worker showNotification (required on Android Chrome & works across desktop + mobile)
      if ("serviceWorker" in navigator) {
        try {
          const reg =
            swRegistrationRef.current ||
            (await registerServiceWorker()) ||
            (await navigator.serviceWorker.ready);

          if (reg && typeof reg.showNotification === "function") {
            await reg.showNotification(title, {
              body,
              icon: "/logo-fallback.png",
              badge: "/swaptics_favicon.ico",
              tag,
              renotify: true,
              data: { url },
            } as NotificationOptions);
            return;
          }
        } catch (err) {
          console.warn("ServiceWorker showNotification fallback:", err);
        }
      }

      // 2. Fallback to standard Window Notification constructor (desktop browsers without SW)
      try {
        const browserNotif = new window.Notification(title, {
          body,
          icon: "/logo-fallback.png",
          tag,
        });
        browserNotif.onclick = () => {
          try {
            window.focus();
          } catch {
            // ignore focus restrictions
          }
          navigate(url);
          browserNotif.close();
        };
      } catch {
        // Browsers that block constructor without SW
      }
    },
    [navigate, registerServiceWorker]
  );

  const triggerAlertForNotification = useCallback(
    (notif: Notification) => {
      if (notifiedIdsRef.current.has(notif.id)) return;
      notifiedIdsRef.current.add(notif.id);

      if (notif.type === "message" && notif.related_id) {
        notifiedChatAtRef.current.set(notif.related_id, Date.now());
      }

      const targetUrl = getNotificationTargetUrl(notif);
      const isActivelyViewingThisChat =
        notif.type === "message" &&
        Boolean(notif.related_id) &&
        window.location.pathname.includes(`/chats/${notif.related_id}`) &&
        document.visibilityState === "visible" &&
        document.hasFocus();

      if (isActivelyViewingThisChat) return;

      // In-app toast
      if (notif.type === "message") {
        const { title, body } = formatBrowserNotificationContent(notif);
        toast(title, {
          description: body,
          action: {
            label: "Open Chat",
            onClick: () => navigate(targetUrl),
          },
        });
      } else {
        toast.info(notif.title, { description: notif.message });
      }

      // Browser / OS notification (phone & laptop)
      void showBrowserNotification(notif);
    },
    [navigate, showBrowserNotification]
  );

  const requestPermission = useCallback(async (): Promise<BrowserPermissionState> => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermissionState("unsupported");
      return "unsupported";
    }

    await registerServiceWorker();

    if (window.Notification.permission === "granted") {
      setPermissionState("granted");
      return "granted";
    }

    try {
      const result = await window.Notification.requestPermission();
      setPermissionState(result);

      if (result === "granted") {
        toast.success("Browser notifications enabled! You'll be alerted when you receive messages.");
        void showBrowserNotification({
          id: `welcome-${Date.now()}`,
          type: "system",
          title: "Swaptics Notifications Enabled",
          message: "You'll get notified right here whenever someone sends you a message.",
          is_read: true,
          related_id: null,
          created_at: new Date().toISOString(),
        });
      } else if (result === "denied") {
        toast.error("Browser notifications were blocked. You can enable them in your browser site settings.");
      }

      return result;
    } catch {
      const current = getCurrentPermission();
      setPermissionState(current);
      return current;
    }
  }, [registerServiceWorker, showBrowserNotification]);

  const fetchNotifications = useCallback(
    async (options: { notifyNew?: boolean } = {}) => {
      if (!user) {
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);

      const items = (data || []) as Notification[];
      setNotifications(items);
      setUnreadCount(items.filter(n => !n.is_read).length);

      if (!initialLoadDoneRef.current) {
        // Seed existing IDs so initial page load doesn't replay historical notifications
        items.forEach(n => notifiedIdsRef.current.add(n.id));
        initialLoadDoneRef.current = true;
        return;
      }

      if (options.notifyNew) {
        // Catch any unread message notifications missed while tab slept or WebSocket reconnected
        const freshUnread = items
          .filter(
            n =>
              !n.is_read &&
              !notifiedIdsRef.current.has(n.id) &&
              new Date(n.created_at).getTime() >= sessionReadyAtRef.current - 5000
          )
          .reverse();
        freshUnread.forEach(n => triggerAlertForNotification(n));
      }
    },
    [user, triggerAlertForNotification]
  );

  // Register Service Worker & listen for SW click navigation messages
  useEffect(() => {
    void registerServiceWorker();

    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      if (
        event.data?.type === "NAVIGATE_TO_CHAT" &&
        typeof event.data.url === "string" &&
        event.data.url.startsWith("/")
      ) {
        navigate(event.data.url);
      }
    };
    navigator.serviceWorker.addEventListener("message", handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
    };
  }, [navigate, registerServiceWorker]);

  // Keep permission state fresh & catch up missed notifications when browser/phone wakes up
  useEffect(() => {
    const handleWakeup = () => {
      setPermissionState(getCurrentPermission());
      if (document.visibilityState === "visible" && user) {
        void fetchNotifications({ notifyNew: true });
      }
    };

    window.addEventListener("focus", handleWakeup);
    window.addEventListener("online", handleWakeup);
    document.addEventListener("visibilitychange", handleWakeup);
    return () => {
      window.removeEventListener("focus", handleWakeup);
      window.removeEventListener("online", handleWakeup);
      document.removeEventListener("visibilitychange", handleWakeup);
    };
  }, [user, fetchNotifications]);

  // Main Realtime subscription + backup messages listener + 25s heartbeat sync
  useEffect(() => {
    initialLoadDoneRef.current = false;
    notifiedIdsRef.current.clear();
    notifiedChatAtRef.current.clear();
    sessionReadyAtRef.current = Date.now();

    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    void fetchNotifications({ notifyNew: false });

    // Attempt quiet initial permission request if browser allows non-gesture prompt (desktop);
    // mobile browsers require tapping the "Enable Alerts" button in NotificationBell.
    if (getCurrentPermission() === "default") {
      try {
        void window.Notification.requestPermission()
          .then(res => setPermissionState(res))
          .catch(() => {});
      } catch {
        // Ignore if browser requires user gesture
      }
    }

    const pendingTimers: ReturnType<typeof setTimeout>[] = [];

    const notifChannel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotif = payload.new as Notification;
          setNotifications(prev =>
            [newNotif, ...prev.filter(n => n.id !== newNotif.id)].slice(0, 20)
          );
          if (!newNotif.is_read) {
            setUnreadCount(prev => prev + 1);
          }
          triggerAlertForNotification(newNotif);
        }
      )
      .subscribe();

    // Backup listener on messages table (already in supabase_realtime & RLS-scoped to user's chats)
    // Guarantees notifications still pop up even if the notifications DB trigger/publication hasn't run.
    const msgBackupChannel = supabase
      .channel(`user-message-alerts-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const msg = payload.new as {
            id: string;
            chat_id: string;
            sender_id: string;
            created_at: string;
          };
          if (!msg || msg.sender_id === user.id) return;

          const timer = setTimeout(() => {
            const lastAlert = notifiedChatAtRef.current.get(msg.chat_id) || 0;
            if (Date.now() - lastAlert > 3000) {
              triggerAlertForNotification({
                id: `msg-${msg.id}`,
                type: "message",
                title: "You have a message in Swaptics",
                message: "Click to open the message directly.",
                is_read: false,
                related_id: msg.chat_id,
                created_at: msg.created_at || new Date().toISOString(),
              });
              void fetchNotifications({ notifyNew: false });
            }
          }, 800);
          pendingTimers.push(timer);
        }
      )
      .subscribe();

    const pollInterval = setInterval(() => {
      void fetchNotifications({ notifyNew: true });
    }, 25000);

    return () => {
      pendingTimers.forEach(t => clearTimeout(t));
      clearInterval(pollInterval);
      void supabase.removeChannel(notifChannel);
      void supabase.removeChannel(msgBackupChannel);
    };
  }, [user, fetchNotifications, triggerAlertForNotification]);

  const markAsRead = useCallback(async (id: string) => {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }, [user]);

  const refetch = useCallback(() => fetchNotifications({ notifyNew: false }), [fetchNotifications]);

  return React.createElement(
    NotificationContext.Provider,
    {
      value: {
        notifications,
        unreadCount,
        permissionState,
        markAsRead,
        markAllAsRead,
        requestPermission,
        refetch,
      },
    },
    children
  );
};

export const useNotifications = () => useContext(NotificationContext);
