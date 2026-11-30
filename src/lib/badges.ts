import { supabase } from "@/integrations/supabase/client";

export interface SellerBadgesResult {
  badgeMap: Record<string, string[]>;
  salonNameMap: Record<string, string>;
  storeNameMap: Record<string, string>;
}

/**
 * Batch-fetches seller badges plus Verified Salon Partner and Verified Retail Partner
 * names for a set of seller IDs. Chunks IDs to avoid query-string length limits and falls
 * back gracefully if newer partner columns have not been migrated yet.
 */
export async function fetchSellerBadgesMap(sellerIds: string[]): Promise<SellerBadgesResult> {
  const uniqueIds = [...new Set(sellerIds.filter(Boolean))];
  const badgeMap: Record<string, string[]> = {};
  const salonNameMap: Record<string, string> = {};
  const storeNameMap: Record<string, string> = {};

  if (uniqueIds.length === 0) {
    return { badgeMap, salonNameMap, storeNameMap };
  }

  const CHUNK_SIZE = 150;
  for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + CHUNK_SIZE);

    let { data, error } = await (supabase as any)
      .from("seller_badges")
      .select("user_id, badge_type, salon_name, store_name")
      .in("user_id", chunk);

    if (error) {
      const mid = await (supabase as any)
        .from("seller_badges")
        .select("user_id, badge_type, salon_name")
        .in("user_id", chunk);

      if (mid.error) {
        const fallback = await (supabase as any)
          .from("seller_badges")
          .select("user_id, badge_type")
          .in("user_id", chunk);
        data = fallback.data;
      } else {
        data = mid.data;
      }
    }

    (data || []).forEach((row: any) => {
      if (!badgeMap[row.user_id]) badgeMap[row.user_id] = [];
      badgeMap[row.user_id].push(row.badge_type);
      if (row.badge_type === "salon_partner" && row.salon_name) {
        salonNameMap[row.user_id] = row.salon_name;
      }
      if (row.badge_type === "retail_partner" && row.store_name) {
        storeNameMap[row.user_id] = row.store_name;
      }
    });
  }

  return { badgeMap, salonNameMap, storeNameMap };
}
