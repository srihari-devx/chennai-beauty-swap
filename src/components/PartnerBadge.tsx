import { BadgeCheck, Building2, Store } from "lucide-react";
import { cn } from "@/lib/utils";

export type PartnerType = "salon" | "retail";

interface PartnerConfig {
  label: string;
  subtitle: string;
  Icon: typeof Store;
  inlineClasses: string;
  badgeCheckFill: string;
  prominentWrapper: string;
  prominentIconBox: string;
  prominentLabel: string;
  cardWrapper: string;
  cardIconBox: string;
  cardLabel: string;
  dotColor: string;
}

const PARTNER_CONFIG: Record<PartnerType, PartnerConfig> = {
  salon: {
    label: "Verified Salon Partner",
    subtitle: "Professional beauty expert — verified salon assessment on Swaptics",
    Icon: Store,
    inlineClasses:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
    badgeCheckFill: "fill-emerald-600",
    prominentWrapper:
      "border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-amber-500/10",
    prominentIconBox: "bg-gradient-to-br from-emerald-600 to-teal-600",
    prominentLabel: "text-emerald-700 dark:text-emerald-300",
    cardWrapper:
      "border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-amber-500/5",
    cardIconBox: "bg-emerald-600",
    cardLabel: "text-emerald-700 dark:text-emerald-300",
    dotColor: "text-emerald-500/60",
  },
  retail: {
    label: "Verified Retail Partner",
    subtitle: "Legitimate retail business — genuine, authentic stock only",
    Icon: Building2,
    inlineClasses:
      "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30",
    badgeCheckFill: "fill-indigo-600",
    prominentWrapper:
      "border-indigo-500/35 bg-gradient-to-r from-indigo-500/10 via-blue-500/10 to-sky-500/10",
    prominentIconBox: "bg-gradient-to-br from-indigo-600 to-blue-600",
    prominentLabel: "text-indigo-700 dark:text-indigo-300",
    cardWrapper:
      "border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-blue-500/10 to-sky-500/5",
    cardIconBox: "bg-indigo-600",
    cardLabel: "text-indigo-700 dark:text-indigo-300",
    dotColor: "text-indigo-500/60",
  },
};

export interface PartnerBadgeProps {
  type: PartnerType;
  partnerName?: string | null;
  variant?: "card" | "prominent" | "inline";
  className?: string;
}

const PartnerBadge = ({
  type,
  partnerName,
  variant = "card",
  className,
}: PartnerBadgeProps) => {
  const cfg = PARTNER_CONFIG[type];
  const Icon = cfg.Icon;
  const fullTitle = partnerName ? `${cfg.label} — ${partnerName}` : cfg.label;

  if (variant === "inline") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
          cfg.inlineClasses,
          className
        )}
        title={fullTitle}
      >
        <BadgeCheck className={cn("w-3.5 h-3.5 text-white flex-shrink-0", cfg.badgeCheckFill)} />
        <span>{cfg.label}</span>
        {partnerName && (
          <>
            <span className={cfg.dotColor}>·</span>
            <span className="font-bold text-foreground truncate max-w-[160px]">{partnerName}</span>
          </>
        )}
      </span>
    );
  }

  if (variant === "prominent") {
    return (
      <div className={cn("rounded-xl border p-3.5 shadow-sm", cfg.prominentWrapper, className)}>
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm flex-shrink-0",
              cfg.prominentIconBox
            )}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider",
                  cfg.prominentLabel
                )}
              >
                <BadgeCheck className={cn("w-3.5 h-3.5 text-white flex-shrink-0", cfg.badgeCheckFill)} />
                {cfg.label}
              </span>
            </div>
            {partnerName && (
              <p className="font-display text-base font-bold text-foreground truncate mt-0.5">
                {partnerName}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-0.5">{cfg.subtitle}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2.5 py-1.5 rounded-xl border",
        cfg.cardWrapper,
        className
      )}
      title={fullTitle}
    >
      <div
        className={cn(
          "w-6 h-6 rounded-lg flex items-center justify-center text-white flex-shrink-0",
          cfg.cardIconBox
        )}
      >
        <Icon className="w-3.5 h-3.5" />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1">
          <BadgeCheck className={cn("w-3 h-3 text-white flex-shrink-0", cfg.badgeCheckFill)} />
          <span
            className={cn(
              "text-[10px] font-bold uppercase tracking-wide truncate",
              cfg.cardLabel
            )}
          >
            {cfg.label}
          </span>
        </div>
        {partnerName && (
          <p className="text-[11px] font-semibold text-foreground truncate mt-0.5">
            {partnerName}
          </p>
        )}
      </div>
    </div>
  );
};

export default PartnerBadge;
