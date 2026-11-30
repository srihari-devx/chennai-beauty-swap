import { Award, Zap, ShieldCheck, Trophy, Sparkles, Store, Building2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const BADGE_CONFIG: Record<string, { label: string; icon: any; color: string; bg: string }> = {
  salon_partner: { label: "Verified Salon Partner", icon: Store, color: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70" },
  retail_partner: { label: "Verified Retail Partner", icon: Building2, color: "text-indigo-700 dark:text-indigo-300", bg: "bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70" },
  influencer: { label: "Influencer", icon: Sparkles, color: "text-pink-600", bg: "bg-pink-50" },
  first_sale: { label: "First Sale", icon: Award, color: "text-amber-600", bg: "bg-amber-50" },
  five_sales: { label: "5 Sales", icon: Trophy, color: "text-purple-600", bg: "bg-purple-50" },
  trusted_seller: { label: "Trusted Seller", icon: ShieldCheck, color: "text-emerald-600", bg: "bg-emerald-50" },
  fast_responder: { label: "Fast Responder", icon: Zap, color: "text-blue-600", bg: "bg-blue-50" },
};

interface SellerBadgesProps {
  badges: string[];
  salonName?: string | null;
  storeName?: string | null;
}

const SellerBadges = ({ badges, salonName, storeName }: SellerBadgesProps) => {
  if (!badges.length) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map(badge => {
        const config = BADGE_CONFIG[badge];
        if (!config) return null;
        const Icon = config.icon;
        const partnerName =
          badge === "salon_partner"
            ? salonName
            : badge === "retail_partner"
              ? storeName
              : null;
        const displayLabel = partnerName
          ? `${config.label} · ${partnerName}`
          : config.label;
        const tooltipText = partnerName
          ? `${config.label}: ${partnerName}`
          : `${config.label} badge earned!`;

        return (
          <Tooltip key={badge}>
            <TooltipTrigger asChild>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${config.bg} ${config.color}`}>
                <Icon className="w-3 h-3 flex-shrink-0" /> {displayLabel}
              </span>
            </TooltipTrigger>
            <TooltipContent className="text-xs">{tooltipText}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
};

export default SellerBadges;
