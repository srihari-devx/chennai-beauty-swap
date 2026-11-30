import PartnerBadge from "@/components/PartnerBadge";

interface SalonPartnerBadgeProps {
  salonName?: string | null;
  variant?: "card" | "prominent" | "inline";
  className?: string;
}

const SalonPartnerBadge = ({
  salonName,
  variant = "card",
  className,
}: SalonPartnerBadgeProps) => (
  <PartnerBadge
    type="salon"
    partnerName={salonName}
    variant={variant}
    className={className}
  />
);

export default SalonPartnerBadge;
