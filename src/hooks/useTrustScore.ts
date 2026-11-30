import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useTrustScore = (sellerId: string | undefined) => {
  const [score, setScore] = useState(0);
  const [badges, setBadges] = useState<string[]>([]);
  const [isVerified, setIsVerified] = useState(false);
  const [isSalonPartner, setIsSalonPartner] = useState(false);
  const [salonName, setSalonName] = useState<string | null>(null);
  const [isRetailPartner, setIsRetailPartner] = useState(false);
  const [storeName, setStoreName] = useState<string | null>(null);

  useEffect(() => {
    if (!sellerId) return;

    const calculate = async () => {
      // Query profiles & seller_badges with graceful fallbacks if partner migrations aren't applied yet
      const profilePromise = supabase
        .from("profiles")
        .select("is_verified, created_at, is_salon_partner, salon_name, is_retail_partner, retail_store_name")
        .eq("user_id", sellerId)
        .single();

      const badgesPromise = (supabase as any)
        .from("seller_badges")
        .select("badge_type, salon_name, store_name")
        .eq("user_id", sellerId);

      const [profileResInitial, ratingsRes, soldRes, badgesResInitial] = await Promise.all([
        profilePromise,
        supabase.from("ratings").select("rating").eq("seller_id", sellerId),
        supabase.from("products").select("id").eq("seller_id", sellerId).eq("is_sold", true),
        badgesPromise,
      ]);

      let profile: any = profileResInitial.data;
      if (profileResInitial.error && /salon|retail/i.test(profileResInitial.error.message || "")) {
        const midProfile = await supabase
          .from("profiles")
          .select("is_verified, created_at, is_salon_partner, salon_name")
          .eq("user_id", sellerId)
          .single();
        if (midProfile.error) {
          const fallbackProfile = await supabase
            .from("profiles")
            .select("is_verified, created_at")
            .eq("user_id", sellerId)
            .single();
          profile = fallbackProfile.data;
        } else {
          profile = midProfile.data;
        }
      }

      let badgeRows: any[] = badgesResInitial.data || [];
      if (badgesResInitial.error) {
        const midBadges = await (supabase as any)
          .from("seller_badges")
          .select("badge_type, salon_name")
          .eq("user_id", sellerId);
        if (midBadges.error) {
          const fallbackBadges = await supabase
            .from("seller_badges")
            .select("badge_type")
            .eq("user_id", sellerId);
          badgeRows = fallbackBadges.data || [];
        } else {
          badgeRows = midBadges.data || [];
        }
      }

      let total = 0;
      const ratings = ratingsRes.data || [];
      const soldCount = soldRes.data?.length || 0;
      const badgeList = badgeRows.map((b: any) => b.badge_type);
      const salonBadge = badgeRows.find((b: any) => b.badge_type === "salon_partner");
      const retailBadge = badgeRows.find((b: any) => b.badge_type === "retail_partner");

      setIsVerified(Boolean(profile?.is_verified));
      setIsSalonPartner(Boolean(salonBadge || profile?.is_salon_partner));
      setSalonName(salonBadge?.salon_name || profile?.salon_name || null);
      setIsRetailPartner(Boolean(retailBadge || profile?.is_retail_partner));
      setStoreName(retailBadge?.store_name || profile?.retail_store_name || null);

      // Verified seller (+30) + invoice verification (+20)
      if (profile?.is_verified) total += 50;

      // 3+ successful sales (+20)
      if (soldCount >= 3) total += 20;

      // Average rating > 4 (+20)
      if (ratings.length > 0) {
        const avg = ratings.reduce((s, r) => s + r.rating, 0) / ratings.length;
        if (avg > 4) total += 20;
      }

      // Account older than 30 days (+10)
      if (profile?.created_at) {
        const daysSince = (Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24);
        if (daysSince >= 30) total += 10;
      }

      setScore(Math.min(100, total));
      setBadges(badgeList);
    };

    calculate();
  }, [sellerId]);

  return { score, badges, isVerified, isSalonPartner, salonName, isRetailPartner, storeName };
};
