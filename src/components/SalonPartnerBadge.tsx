import { BadgeCheck, Store } from "lucide-react";
import { cn } from "@/lib/utils";

interface SalonPartnerBadgeProps {
  salonName?: string | null;
  variant?: "card" | "prominent" | "inline";
  className?: string;
}

const SalonPartnerBadge = ({
  salonName,
  variant = "card",
  className,
}: SalonPartnerBadgeProps) => {
  if (variant === "inline") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
          className
        )}
        title={salonName ? `Verified Salon Partner — ${salonName}` : "Verified Salon Partner"}
      >
        <BadgeCheck className="w-3.5 h-3.5 fill-emerald-600 text-white flex-shrink-0" />
        <span>Verified Salon Partner</span>
        {salonName && (
          <>
            <span className="text-emerald-500/60">·</span>
            <span className="font-bold text-foreground truncate max-w-[160px]">{salonName}</span>
          </>
        )}
      </span>
    );
  }

  if (variant === "prominent") {
    return (
      <div
        className={cn(
          "rounded-xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-amber-500/10 p-3.5 shadow-sm",
          className
        )}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-sm flex-shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="w-3.5 h-3.5 fill-emerald-600 text-white flex-shrink-0" />
                Verified Salon Partner
              </span>
            </div>
            {salonName && (
              <p className="font-display text-base font-bold text-foreground truncate mt-0.5">
                {salonName}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">
              Professional beauty expert — verified salon assessment on Swaptics
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default "card" variant — clearly visible under every listing on ProductCard
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-amber-500/5",
        className
      )}
      title={salonName ? `Verified Salon Partner: ${salonName}` : "Verified Salon Partner"}
    >
      <div className="w-6 h-6 rounded-lg bg-emerald-600 flex items-center justify-center text-white flex-shrink-0">
        <Store className="w-3.5 h-3.5" />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1">
          <BadgeCheck className="w-3 h-3 fill-emerald-600 text-white flex-shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 truncate">
            Verified Salon Partner
          </span>
        </div>
        {salonName && (
          <p className="text-[11px] font-semibold text-foreground truncate mt-0.5">
            {salonName}
          </p>
        )}
      </div>
    </div>
  );
};

export default SalonPartnerBadge;
