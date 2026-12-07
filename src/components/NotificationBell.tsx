import { Bell, BellRing, MessageCircle, Tag, ShoppingBag, MapPin, Check, AlertCircle } from "lucide-react";
import { useNotifications, Notification } from "@/hooks/useNotifications";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

const iconMap: Record<string, any> = {
  message: MessageCircle,
  sold: ShoppingBag,
  price_reduced: Tag,
  new_product: MapPin,
};

const NotificationBell = () => {
  const {
    notifications,
    unreadCount,
    permissionState,
    markAsRead,
    markAllAsRead,
    requestPermission,
  } = useNotifications();
  const navigate = useNavigate();

  const handleClick = (notif: Notification) => {
    void markAsRead(notif.id);
    if (notif.related_id) {
      if (notif.type === "message") navigate(`/chats/${notif.related_id}`);
      else navigate(`/product/${notif.related_id}`);
    } else if (notif.type === "message") {
      navigate("/chats");
    }
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="relative p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : (
            permissionState === "default" && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500"
                title="Tap to enable browser alerts"
              />
            )
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 rounded-2xl border-border shadow-beauty" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="font-display font-semibold text-foreground text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead} className="text-xs text-primary h-7">
              <Check className="w-3 h-3 mr-1" /> Mark all read
            </Button>
          )}
        </div>

        {/* Browser Push Permission Callout (important for phones & browsers requiring click gesture) */}
        {permissionState === "default" && (
          <div className="px-4 py-3 bg-primary/5 border-b border-border flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground flex items-center gap-1">
                <BellRing className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                Get browser alerts
              </p>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">
                Enable alerts for instant message popups on phone &amp; laptop.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => void requestPermission()}
              className="gradient-cta border-0 text-primary-foreground text-xs h-7 px-2.5 rounded-lg flex-shrink-0"
            >
              Enable
            </Button>
          </div>
        )}
        {permissionState === "denied" && (
          <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-border flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-snug">
              Browser notifications are blocked. Allow Notifications in your browser&apos;s site settings to receive message alerts.
            </p>
          </div>
        )}

        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm">
              <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No notifications yet
            </div>
          ) : (
            notifications.map((notif) => {
              const Icon = iconMap[notif.type] || Bell;
              return (
                <button
                  key={notif.id}
                  onClick={() => handleClick(notif)}
                  className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors border-b border-border last:border-0 ${
                    !notif.is_read ? "bg-primary/5" : ""
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    !notif.is_read ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!notif.is_read ? "font-semibold text-foreground" : "text-foreground"}`}>
                      {notif.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{notif.message}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!notif.is_read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
