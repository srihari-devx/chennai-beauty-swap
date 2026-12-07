import { useState } from "react";
import { BellRing, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";

const DISMISS_KEY = "swaptics_notif_banner_dismissed";

const NotificationPermissionBanner = () => {
  const { user } = useAuth();
  const { permissionState, requestPermission } = useNotifications();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (!user || permissionState !== "default" || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage restrictions
    }
  };

  return (
    <div className="bg-primary/10 border-b border-primary/20 px-4 py-2">
      <div className="container max-w-6xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BellRing className="w-4 h-4 text-primary flex-shrink-0" />
          <p className="text-xs sm:text-sm text-foreground truncate">
            Enable browser alerts to get notified instantly on your phone or laptop when you receive a message in Swaptics.
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Button
            type="button"
            size="sm"
            onClick={() => void requestPermission()}
            className="gradient-cta border-0 text-primary-foreground text-xs h-7 px-3 rounded-lg"
          >
            Enable Alerts
          </Button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss notification prompt"
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-background/60 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationPermissionBanner;
