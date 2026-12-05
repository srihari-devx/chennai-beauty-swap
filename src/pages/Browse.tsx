import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import PriceRangeFilter, { PriceFilterRange } from "@/components/PriceRangeFilter";
import { Search, SlidersHorizontal, X, Sparkles, ChevronDown, IndianRupee } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS, INDIAN_STATES } from "@/lib/constants";
import { fetchSellerBadgesMap } from "@/lib/badges";
import { useSEO } from "@/hooks/useSEO";

const Browse = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [condition, setCondition] = useState("");
  const [area, setArea] = useState("");
  const [priceRange, setPriceRange] = useState<PriceFilterRange>([0, null]);
  const [sliderMaxPrice, setSliderMaxPrice] = useState(10000);
  const [showFilters, setShowFilters] = useState(false);
  const [sellerBadgeMap, setSellerBadgeMap] = useState<Record<string, string[]>>({});
  const [salonNameMap, setSalonNameMap] = useState<Record<string, string>>({});
  const [storeNameMap, setStoreNameMap] = useState<Record<string, string>>({});
  const [influencerIds, setInfluencerIds] = useState<Set<string>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Finding 13: Dynamic SEO metadata based on filter
  const categoryLabel = PRODUCT_CATEGORIES.find(c => c.value === category)?.label;
  useSEO({
    title: categoryLabel ? `Browse ${categoryLabel}` : "Browse All Cosmetics & Beauty Swaps",
    description: `Explore unused skincare, makeup, haircare, and fragrances from trusted beauty community members. Filter by brand, condition, price, and location.`,
    type: "website",
  });

  // Fetch influencer user_ids and max product price on mount
  useEffect(() => {
    const fetchInitialMeta = async () => {
      const [infRes, maxPriceRes] = await Promise.all([
        supabase.from("influencers").select("user_id").eq("status", "active"),
        supabase
          .from("products")
          .select("selling_price")
          .eq("is_sold", false)
          .order("selling_price", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (infRes.data) {
        setInfluencerIds(new Set(infRes.data.map((d: any) => d.user_id)));
      }
      if (maxPriceRes.data?.selling_price) {
        const highest = Number(maxPriceRes.data.selling_price);
        setSliderMaxPrice(Math.max(10000, Math.ceil(highest / 1000) * 1000));
      }
    };
    fetchInitialMeta();
  }, []);

  // Sort helper: influencer-owned products first, then the rest (preserving original order within each group)
  const sortWithInfluencerPriority = useCallback((items: any[]) => {
    if (influencerIds.size === 0) return items;
    const influencerProducts = items.filter(p => influencerIds.has(p.seller_id));
    const otherProducts = items.filter(p => !influencerIds.has(p.seller_id));
    return [...influencerProducts, ...otherProducts];
  }, [influencerIds]);

  const fetchProducts = useCallback(async (searchTerm?: string) => {
    setLoading(true);
    const term = searchTerm !== undefined ? searchTerm : search;

    const buildQuery = () => {
      let query = supabase
        .from("products")
        .select("*")
        .eq("is_sold", false)
        .order("created_at", { ascending: false });

      if (category) query = query.eq("category", category as any);
      if (condition) query = query.eq("condition", condition as any);
      if (area) query = query.ilike("area", `%${area}%`);
      if (priceRange[0] > 0) query = query.gte("selling_price", priceRange[0]);
      if (priceRange[1] !== null) query = query.lte("selling_price", priceRange[1]);
      if (term) {
        // Split term into individual words
        const words = term.trim().split(/\s+/).filter(Boolean);
        if (words.length > 0) {
          // Create an OR condition for EVERY word across multiple fields
          // e.g. "Lakme foundation" -> name.ilike.%Lakme%, brand.ilike.%Lakme%, name.ilike.%foundation% ...
          const orConditions = words.flatMap(w => [
            `name.ilike.%${w}%`,
            `brand.ilike.%${w}%`,
            `reason_for_selling.ilike.%${w}%`
          ]).join(',');
          query = query.or(orConditions);
        }
      }
      return query;
    };

    // Paginate in batches of 1000 so products past PostgREST's default 1000-row cap are all loaded
    const results: any[] = [];
    const BATCH_SIZE = 1000;
    for (let from = 0; ; from += BATCH_SIZE) {
      const { data, error } = await buildQuery().range(from, from + BATCH_SIZE - 1);
      if (error || !data || data.length === 0) break;
      results.push(...data);
      if (data.length < BATCH_SIZE) break;
    }

    // Apply influencer priority sorting
    const sortedResults = sortWithInfluencerPriority(results);
    setProducts(sortedResults);

    // Fetch recommendations when there's a search term
    let recResults: any[] = [];
    if (term && results.length > 0) {
      recResults = await fetchRecommendations(results, term);
    } else if (term && results.length === 0) {
      // No exact matches — show recommendations from all products
      recResults = await fetchFallbackRecommendations(term);
    } else {
      setRecommendations([]);
    }

    setLoading(false);

    // Batch-fetch seller badges, Salon Partner names, and Retail Partner store names
    const allSellerIds = [...results, ...recResults].map((p: any) => p.seller_id);
    if (allSellerIds.length > 0) {
      const { badgeMap, salonNameMap: salons, storeNameMap: stores } = await fetchSellerBadgesMap(allSellerIds);
      setSellerBadgeMap(badgeMap);
      setSalonNameMap(salons);
      setStoreNameMap(stores);
    } else {
      setSellerBadgeMap({});
      setSalonNameMap({});
      setStoreNameMap({});
    }
  }, [search, category, condition, area, priceRange, sortWithInfluencerPriority]);

  const fetchRecommendations = async (matchedProducts: any[], _searchTerm: string) => {
    // Get categories and price range from matched products
    const matchedIds = new Set(matchedProducts.map(p => p.id));
    const matchedCategories = [...new Set(matchedProducts.map(p => p.category))];
    const avgPrice = matchedProducts.reduce((s, p) => s + Number(p.selling_price), 0) / matchedProducts.length;
    const priceLow = Math.max(0, avgPrice * 0.5);
    const priceHigh = avgPrice * 2;

    const recQuery = supabase
      .from("products")
      .select("*")
      .in("category", matchedCategories as any)
      .gte("selling_price", priceLow)
      .lte("selling_price", priceHigh)
      .eq("is_sold", false)
      .order("created_at", { ascending: false })
      .limit(12);

    const { data: recData } = await recQuery;
    // Filter out products already in results
    const recs = sortWithInfluencerPriority((recData || []).filter(p => !matchedIds.has(p.id)).slice(0, 6));
    setRecommendations(recs);
    return recs;
  };

  const fetchFallbackRecommendations = async (searchTerm: string) => {
    // Try to match category names to the search term
    const matchedCat = PRODUCT_CATEGORIES.find(c =>
      c.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.value.toLowerCase().includes(searchTerm.toLowerCase())
    );

    let query = supabase
      .from("products")
      .select("*")
      .eq("is_sold", false)
      .order("created_at", { ascending: false })
      .limit(6);

    if (matchedCat) {
      query = query.eq("category", matchedCat.value as any);
    }

    const { data } = await query;
    const recs = sortWithInfluencerPriority(data || []);
    setRecommendations(recs);
    return recs;
  };

  // Debounced search effect
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchProducts(search);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  // Filter changes trigger immediate fetch
  useEffect(() => {
    fetchProducts();
  }, [category, condition, area, priceRange]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts();
  };

  const clearFilters = () => {
    setCategory("");
    setCondition("");
    setArea("");
    setPriceRange([0, null]);
    setSearch("");
  };

  const hasPriceFilter = priceRange[0] > 0 || priceRange[1] !== null;
  const activeFilters = [category, condition, area, hasPriceFilter].filter(Boolean).length;
  const priceButtonLabel = !hasPriceFilter
    ? "Price: All"
    : priceRange[1] === null
      ? `Price: ₹${priceRange[0].toLocaleString("en-IN")}+`
      : `₹${priceRange[0].toLocaleString("en-IN")} – ₹${priceRange[1].toLocaleString("en-IN")}`;

  const FilterPanel = () => (
    <div className="space-y-6">
      {/* Category */}
      <div>
        <p className="text-sm font-semibold text-foreground mb-3">Category</p>
        <div className="grid grid-cols-2 gap-2">
          {PRODUCT_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategory(category === cat.value ? "" : cat.value)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                category === cat.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/40"
              }`}
            >
              <span>{cat.emoji}</span> {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Condition */}
      <div>
        <p className="text-sm font-semibold text-foreground mb-3">Condition</p>
        <div className="flex flex-col gap-2">
          {PRODUCT_CONDITIONS.map((cond) => (
            <button
              key={cond.value}
              onClick={() => setCondition(condition === cond.value ? "" : cond.value)}
              className={`flex items-center px-3 py-2 rounded-xl text-xs font-medium border transition-all text-left ${
                condition === cond.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/40"
              }`}
            >
              {cond.label}
            </button>
          ))}
        </div>
      </div>

      {/* Area */}
      <div>
        <p className="text-sm font-semibold text-foreground mb-3">Location (State)</p>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All States</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <PriceRangeFilter
        value={priceRange}
        onChange={setPriceRange}
        min={0}
        max={sliderMaxPrice}
        step={50}
      />

      {activeFilters > 0 && (
        <Button variant="outline" onClick={clearFilters} className="w-full rounded-xl text-sm">
          <X className="w-4 h-4" /> Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Fixed/Sticky Top Filter Bar (pinned directly under the h-24 Navbar) */}
      <div className="bg-card/95 backdrop-blur-md border-b border-border px-4 py-3 sticky top-24 z-30 shadow-sm">
        <div className="container max-w-6xl mx-auto space-y-2.5">
          {/* Primary row: Search + Desktop Top Filter Controls + Mobile Filter Drawer */}
          <div className="flex gap-2.5 items-center flex-wrap">
            <form onSubmit={handleSearch} className="flex-1 min-w-[200px] flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search brands, products, categories..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 rounded-xl border-border bg-background"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <Button type="submit" className="gradient-cta border-0 text-primary-foreground rounded-xl px-5 h-10">
                Search
              </Button>
            </form>

            {/* Desktop Horizontal Filters */}
            <div className="hidden md:flex items-center gap-2 flex-wrap">
              {/* Condition Filter */}
              <select
                aria-label="Filter by condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={`h-10 rounded-xl border px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring transition-colors ${
                  condition
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-input bg-background text-foreground"
                }`}
              >
                <option value="">All Conditions</option>
                {PRODUCT_CONDITIONS.map((cond) => (
                  <option key={cond.value} value={cond.value}>
                    {cond.label}
                  </option>
                ))}
              </select>

              {/* Location (State) Filter */}
              <select
                aria-label="Filter by state"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className={`h-10 rounded-xl border px-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring transition-colors max-w-[165px] ${
                  area
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-input bg-background text-foreground"
                }`}
              >
                <option value="">All States</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              {/* Price Range Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={`h-10 rounded-xl text-xs font-medium gap-1.5 px-3 ${
                      hasPriceFilter
                        ? "border-primary bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
                        : "border-input bg-background text-foreground"
                    }`}
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    <span>{priceButtonLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 rounded-2xl p-4 shadow-beauty">
                  <PriceRangeFilter
                    value={priceRange}
                    onChange={setPriceRange}
                    min={0}
                    max={sliderMaxPrice}
                    step={50}
                  />
                </PopoverContent>
              </Popover>

              {activeFilters > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-10 rounded-xl text-xs text-muted-foreground hover:text-foreground px-2.5 gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear ({activeFilters})
                </Button>
              )}
            </div>

            {/* Mobile filter button */}
            <Sheet open={showFilters} onOpenChange={setShowFilters}>
              <SheetTrigger asChild>
                <Button variant="outline" className="md:hidden rounded-xl h-10 relative">
                  <SlidersHorizontal className="w-4 h-4" />
                  {activeFilters > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                      {activeFilters}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 overflow-y-auto">
                <SheetHeader>
                  <SheetTitle className="font-display">Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <FilterPanel />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Secondary row: Fixed horizontal Category pill bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                category === ""
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              }`}
            >
              All Categories
            </button>
            {PRODUCT_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(category === cat.value ? "" : cat.value)}
                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  category === cat.value
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full-width Products Section */}
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <div>
          <div className="mb-4">
            <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
              {category ? `${PRODUCT_CATEGORIES.find(c => c.value === category)?.label || category} Cosmetics` : "Browse Beauty Products"}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Find unused and gently used makeup, skincare, and beauty essentials across India.
            </p>
          </div>
          <div className="flex items-center justify-between mb-6">
            <p className="text-muted-foreground text-sm">
              {loading ? "Loading..." : `${products.length} product${products.length !== 1 ? "s" : ""} found`}
            </p>
            {search && (
              <p className="text-xs text-muted-foreground">
                Results for "<span className="text-foreground font-medium">{search}</span>"
              </p>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl bg-muted animate-pulse aspect-[3/4]" />
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    sellerBadges={sellerBadgeMap[product.seller_id] || []}
                    salonName={salonNameMap[product.seller_id]}
                    storeName={storeNameMap[product.seller_id]}
                  />
                ))}
              </div>

              {/* Recommendations */}
              {recommendations.length > 0 && (
                <div className="mt-10">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <h3 className="font-display text-lg font-semibold text-foreground">You may also like</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {recommendations.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        sellerBadges={sellerBadgeMap[product.seller_id] || []}
                        salonName={salonNameMap[product.seller_id]}
                        storeName={storeNameMap[product.seller_id]}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div>
              <div className="text-center py-12">
                <div className="text-5xl mb-4">🔍</div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">No exact matches found</h3>
                <p className="text-muted-foreground text-sm mb-4">Try adjusting your filters or search term</p>
                <Button variant="outline" onClick={clearFilters} className="rounded-xl">
                  Clear Filters
                </Button>
              </div>

              {/* Fallback Recommendations */}
              {recommendations.length > 0 && (
                <div className="mt-8">
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="w-5 h-5 text-primary" />
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {search ? "Similar products you might like" : "Trending products"}
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {recommendations.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        sellerBadges={sellerBadgeMap[product.seller_id] || []}
                        salonName={salonNameMap[product.seller_id]}
                        storeName={storeNameMap[product.seller_id]}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Browse;
