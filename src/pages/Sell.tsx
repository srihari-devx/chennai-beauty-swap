import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, Camera, ArrowLeft, Lightbulb, Building2, Package } from "lucide-react";
import { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS, INDIAN_STATES } from "@/lib/constants";
import { toast } from "sonner";
import { useTrustScore } from "@/hooks/useTrustScore";
import ListingSharePrompt from "@/components/ListingSharePrompt";

const parseArea = (areaString: string) => {
  if (!areaString) return { city: "", state: "" };
  const parts = areaString.split(",");
  if (parts.length >= 2) {
    const statePart = parts[parts.length - 1].trim();
    const cityPart = parts.slice(0, parts.length - 1).join(",").trim();
    return { city: cityPart, state: statePart };
  }
  return { city: areaString.trim(), state: "" };
};

const Sell = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // present when editing
  const isEditMode = !!id;
  const { user, profile } = useAuth();
  const { isRetailPartner: isRetailBadgePartner, storeName: retailBadgeStoreName } = useTrustScore(user?.id);
  const isRetailPartner = isRetailBadgePartner || Boolean(profile?.is_retail_partner);
  const resolvedStoreName = retailBadgeStoreName || profile?.retail_store_name;
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [removedExistingImages, setRemovedExistingImages] = useState<string[]>([]);
  const [showPhotoTips, setShowPhotoTips] = useState(false);
  const [originalSellingPrice, setOriginalSellingPrice] = useState<number | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [newListedProduct, setNewListedProduct] = useState<{
    id: string;
    name: string;
    brand: string;
    sellingPrice: number;
    originalPrice: number;
    image?: string;
    area?: string;
  } | null>(null);
  const [form, setForm] = useState({
    brand: "",
    name: "",
    category: "lipstick",
    condition: "sealed",
    expiry_date: "",
    original_price: "",
    selling_price: "",
    reason_for_selling: "",
    units_available: "",
    city: "",
    state: "",
  });

  useEffect(() => {
    if (profile?.area && !isEditMode) {
      const { city, state } = parseArea(profile.area);
      setForm(f => ({ ...f, city, state }));
    }
  }, [profile]);

  useEffect(() => {
    if (isRetailPartner && !isEditMode) {
      setForm(f => (f.units_available === "" ? { ...f, units_available: "1" } : f));
    }
  }, [isRetailPartner, isEditMode]);

  // Fetch existing product data in edit mode
  useEffect(() => {
    if (!isEditMode || !id || !user) return;
    const fetchProduct = async () => {
      setFetching(true);
      const { data: product, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !product) {
        toast.error("Product not found");
        navigate("/dashboard");
        return;
      }

      // Only the seller can edit
      if (product.seller_id !== user.id) {
        toast.error("You can only edit your own products");
        navigate("/dashboard");
        return;
      }

      const { city, state } = parseArea(product.area || "");
      setForm({
        brand: product.brand,
        name: product.name,
        category: product.category,
        condition: product.condition,
        expiry_date: product.expiry_date || "",
        original_price: String(product.original_price),
        selling_price: String(product.selling_price),
        reason_for_selling: product.reason_for_selling || "",
        units_available: product.units_available != null ? String(product.units_available) : "",
        city,
        state,
      });
      setExistingImages(product.images || []);
      setOriginalSellingPrice(Number(product.selling_price));
      setFetching(false);
    };
    fetchProduct();
  }, [id, user, isEditMode]);

  // Fix #13: Validate file type, size, and format before accepting
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per image
  const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
  const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];

  const validateImageFile = (file: File): string | null => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return `"${file.name}" exceeds 5MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`;
    }
    // Check MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return `"${file.name}" is not a supported image format. Use JPEG, PNG, or WebP.`;
    }
    // Check extension (defense in depth)
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `"${file.name}" has an unsupported file extension.`;
    }
    return null;
  };

  const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const totalImages = existingImages.length - removedExistingImages.length + images.length + files.length;
    if (totalImages > 5) {
      toast.error("Maximum 5 images allowed");
      return;
    }
    // Validate each file
    for (const file of files) {
      const error = validateImageFile(file);
      if (error) {
        toast.error(error);
        return;
      }
    }
    const newFiles = [...images, ...files].slice(0, 5 - (existingImages.length - removedExistingImages.length));
    setImages(newFiles);
    setImagePreviews(newFiles.map(f => URL.createObjectURL(f)));
  };

  const removeNewImage = (i: number) => {
    const newImages = images.filter((_, idx) => idx !== i);
    const newPreviews = imagePreviews.filter((_, idx) => idx !== i);
    setImages(newImages);
    setImagePreviews(newPreviews);
  };

  const removeExistingImage = (url: string) => {
    setRemovedExistingImages(prev => [...prev, url]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const keptExisting = existingImages.filter(img => !removedExistingImages.includes(img));
    const totalImages = keptExisting.length + images.length;

    if (totalImages === 0) {
      toast.error("Please upload at least one image");
      return;
    }

    // Fix #19: Business validation — enforce positive prices and valid data
    const originalPrice = parseFloat(form.original_price);
    const sellingPrice = parseFloat(form.selling_price);

    if (!form.brand.trim()) { toast.error("Brand name is required."); return; }
    if (!form.name.trim()) { toast.error("Product name is required."); return; }
    if (!form.city.trim()) { toast.error("City is required."); return; }
    if (!form.state) { toast.error("State is required."); return; }
    if (isNaN(originalPrice) || originalPrice <= 0) { toast.error("Original price must be greater than ₹0."); return; }
    if (isNaN(sellingPrice) || sellingPrice <= 0) { toast.error("Selling price must be greater than ₹0."); return; }
    if (sellingPrice > originalPrice) { toast.error("Selling price cannot exceed original price."); return; }
    if (form.brand.trim().length > 100) { toast.error("Brand name is too long (max 100 characters)."); return; }
    if (form.name.trim().length > 200) { toast.error("Product name is too long (max 200 characters)."); return; }
    if (form.reason_for_selling && form.reason_for_selling.length > 1000) { toast.error("Reason is too long (max 1000 characters)."); return; }

    let parsedUnits: number | null | undefined;
    if (isRetailPartner || form.units_available.trim() !== "") {
      if (form.units_available.trim() === "") {
        if (isEditMode) parsedUnits = null;
      } else {
        const unitsNum = Number(form.units_available);
        if (!Number.isInteger(unitsNum) || unitsNum < 1 || unitsNum > 10000) {
          toast.error("Units available must be a whole number between 1 and 10,000.");
          return;
        }
        parsedUnits = unitsNum;
      }
    }

    setLoading(true);

    try {
      // Upload new images
      const newImageUrls: string[] = [];
      for (const file of images) {
        const ext = file.name.split(".").pop();
        const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(path, file);
        if (uploadError) throw uploadError;
        const { data: { publicUrl } } = supabase.storage
          .from("product-images")
          .getPublicUrl(path);
        newImageUrls.push(publicUrl);
      }

      const allImages = [...keptExisting, ...newImageUrls];
      const newSellingPrice = parseFloat(form.selling_price);

      const fullArea = `${form.city.trim()}, ${form.state}`;

      if (isEditMode && id) {
        // Track price reduction
        const updateData: any = {
          brand: form.brand,
          name: form.name,
          category: form.category as any,
          condition: form.condition as any,
          expiry_date: form.expiry_date || null,
          original_price: parseFloat(form.original_price),
          selling_price: newSellingPrice,
          reason_for_selling: form.reason_for_selling || null,
          images: allImages,
          area: fullArea as any,
          ...(parsedUnits !== undefined ? { units_available: parsedUnits } : {}),
        };

        // If price was reduced, track it
        if (originalSellingPrice !== null && newSellingPrice < originalSellingPrice) {
          updateData.previous_price = originalSellingPrice;
          updateData.price_reduced_at = new Date().toISOString();
        }

        const { error } = await supabase.from("products").update(updateData).eq("id", id);
        if (error) throw error;
        toast.success("Product updated successfully! ✅");
        navigate("/dashboard");
      } else {
        // Create new product
        const { data: newProd, error } = await supabase.from("products").insert({
          seller_id: user.id,
          brand: form.brand,
          name: form.name,
          category: form.category as any,
          condition: form.condition as any,
          expiry_date: form.expiry_date || null,
          original_price: parseFloat(form.original_price),
          selling_price: newSellingPrice,
          reason_for_selling: form.reason_for_selling || null,
          images: allImages,
          area: fullArea as any,
          ...(parsedUnits !== undefined ? { units_available: parsedUnits } : {}),
        }).select().single();
        if (error) throw error;
        toast.success("Product listed successfully! 🎉");

        // The second a listing goes live, prompt the seller with a pre-formatted graphic
        setNewListedProduct({
          id: newProd?.id || "",
          name: form.name,
          brand: form.brand,
          sellingPrice: newSellingPrice,
          originalPrice: parseFloat(form.original_price),
          image: allImages[0] || "",
          area: fullArea,
        });
        setShowShareModal(true);
        return;
      }
    } catch (err: any) {
      toast.error(err.message || `Failed to ${isEditMode ? "update" : "list"} product`);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  const keptExisting = existingImages.filter(img => !removedExistingImages.includes(img));
  const totalImageCount = keptExisting.length + images.length;

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container max-w-2xl mx-auto">
        <div className="mb-8">
          {isEditMode && (
            <button onClick={() => navigate("/dashboard")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </button>
          )}
          <h1 className="font-display text-3xl font-bold text-foreground mb-1">
            {isEditMode ? "Edit Product" : "Sell a Product"}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode
              ? "Update your product details below."
              : "List your unused beauty product and connect with buyers across India."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image Upload */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-card">
            <div className="flex items-center justify-between mb-1">
              <Label className="text-base font-semibold">Product Photos <span className="text-destructive">*</span></Label>
              <button
                type="button"
                onClick={() => setShowPhotoTips(t => !t)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full border transition-all duration-200 cursor-pointer ${showPhotoTips
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                  }`}
                aria-expanded={showPhotoTips}
              >
                <Lightbulb className="w-3.5 h-3.5" />
                Photo Tips
              </button>
            </div>
            {/* Photo Tips Panel */}
            <div
              className="overflow-hidden transition-all duration-300 ease-in-out"
              style={{ maxHeight: showPhotoTips ? "400px" : "0px", opacity: showPhotoTips ? 1 : 0 }}
            >
              <div className="mt-2 mb-4 p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 space-y-3">
                <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <span className="text-base">📸</span> Take these photos to sell faster:
                </p>
                <div className="space-y-2.5">
                  <div className="flex gap-3 items-start">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-200/60 flex items-center justify-center text-xs font-bold text-amber-800">1</span>
                    <div>
                      <p className="text-xs font-semibold text-amber-900">Proof of Purchase</p>
                      <p className="text-[11px] text-amber-700 leading-relaxed">A clear photo of your retail bill, order history screen, or email invoice.</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-200/60 flex items-center justify-center text-xs font-bold text-amber-800">2</span>
                    <div>
                      <p className="text-xs font-semibold text-amber-900">Batch / MFG Code</p>
                      <p className="text-[11px] text-amber-700 leading-relaxed">A crisp, zoomed-in photo of the alphanumeric code stamped on the product.</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-200/60 flex items-center justify-center text-xs font-bold text-amber-800">3</span>
                    <div>
                      <p className="text-xs font-semibold text-amber-900">Actual Condition</p>
                      <p className="text-[11px] text-amber-700 leading-relaxed">Show the inside of the eyeshadow palette, the lipstick tip, or hold the liquid foundation bottle up against the light to show the true level.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mb-4">Upload 1–5 photos. First photo will be the cover image.</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
              {/* Existing images (edit mode) */}
              {keptExisting.map((url, i) => (
                <div key={`existing-${i}`} className="relative aspect-square rounded-xl overflow-hidden border border-border shadow-sm">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  {i === 0 && images.length === 0 && (
                    <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[9px] px-1.5 py-0.5 rounded-full font-bold">Cover</div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeExistingImage(url)}
                    className="absolute top-1 right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center hover:opacity-90"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {/* New images */}
              {imagePreviews.map((preview, i) => (
                <div key={`new-${i}`} className="relative aspect-square rounded-xl overflow-hidden border border-border shadow-sm">
                  <img src={preview} alt="" className="w-full h-full object-cover" />
                  {i === 0 && keptExisting.length === 0 && (
                    <div className="absolute top-1 left-1 bg-primary text-primary-foreground text-[9px] px-1.5 py-0.5 rounded-full font-bold">Cover</div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeNewImage(i)}
                    className="absolute top-1 right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center hover:opacity-90"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {totalImageCount < 5 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-all">
                  <Camera className="w-6 h-6 text-muted-foreground mb-1" />
                  <span className="text-xs text-muted-foreground">Add Photo</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageAdd} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Product Details */}
          <div className="bg-card rounded-2xl border border-border p-5 shadow-card space-y-4">
            <h3 className="font-semibold text-foreground text-base">Product Details</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Brand <span className="text-destructive">*</span></Label>
                <Input placeholder="e.g. Lakme, Maybelline" value={form.brand} onChange={e => setForm(f => ({ ...f, brand: e.target.value }))} required className="rounded-xl" maxLength={100} />
              </div>
              <div className="space-y-1.5">
                <Label>Product Name <span className="text-destructive">*</span></Label>
                <Input placeholder="e.g. Matte Lipstick Red" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="rounded-xl" maxLength={200} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category <span className="text-destructive">*</span></Label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} required className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                  {PRODUCT_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.emoji} {c.label}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Condition <span className="text-destructive">*</span></Label>
                <select value={form.condition} onChange={e => setForm(f => ({ ...f, condition: e.target.value }))} required className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                  {PRODUCT_CONDITIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Original Price (₹) <span className="text-destructive">*</span></Label>
                <Input type="number" placeholder="599" min="0" value={form.original_price} onChange={e => setForm(f => ({ ...f, original_price: e.target.value }))} required className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Selling Price (₹) <span className="text-destructive">*</span></Label>
                <Input type="number" placeholder="299" min="0" value={form.selling_price} onChange={e => setForm(f => ({ ...f, selling_price: e.target.value }))} required className="rounded-xl" />
                {isEditMode && originalSellingPrice !== null && parseFloat(form.selling_price) < originalSellingPrice && (
                  <p className="text-xs text-amber-600 font-medium">💰 Price reduced from ₹{originalSellingPrice}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Expiry Date</Label>
                <Input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} className="rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>City <span className="text-destructive">*</span></Label>
                <Input
                  type="text"
                  placeholder="e.g. Bangalore, Mumbai"
                  value={form.city}
                  onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                  required
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label>State <span className="text-destructive">*</span></Label>
                <select
                  value={form.state}
                  onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                  required
                  className="w-full h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="" disabled>Select State</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Reason for Selling</Label>
              <textarea
                placeholder="e.g. Wrong shade, doesn't suit my skin tone..."
                value={form.reason_for_selling}
                onChange={e => setForm(f => ({ ...f, reason_for_selling: e.target.value }))}
                className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none h-20"
                maxLength={1000}
              />
            </div>

            {(isRetailPartner || form.units_available !== "") && (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <Label htmlFor="unitsAvailable" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                      Units Available
                      {resolvedStoreName && (
                        <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                          · {resolvedStoreName}
                        </span>
                      )}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Show buyers how many genuine units of this item your store currently has in stock.
                    </p>
                  </div>
                </div>
                <div className="relative max-w-[200px]">
                  <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-600" />
                  <Input
                    id="unitsAvailable"
                    type="number"
                    min={1}
                    max={10000}
                    step={1}
                    placeholder="e.g. 10"
                    value={form.units_available}
                    onChange={e => setForm(f => ({ ...f, units_available: e.target.value }))}
                    className="pl-9 rounded-xl bg-background"
                  />
                </div>
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={loading}
            size="lg"
            className="w-full gradient-cta border-0 text-primary-foreground rounded-xl"
          >
            <Upload className="w-4 h-4" />
            {loading
              ? (isEditMode ? "Updating product..." : "Listing your product...")
              : (isEditMode ? "Save Changes" : "List Product")}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            {isEditMode
              ? "Your product listing will be updated immediately."
              : "By listing, you confirm the product details are accurate and agree to meet buyers in public places."}
          </p>
        </form>
      </div>

      {/* Share Prompt Graphic Modal — triggers the second a listing goes live */}
      {showShareModal && newListedProduct && (
        <ListingSharePrompt
          productId={newListedProduct.id}
          productName={newListedProduct.name}
          productBrand={newListedProduct.brand}
          sellingPrice={newListedProduct.sellingPrice}
          originalPrice={newListedProduct.originalPrice}
          productImage={newListedProduct.image}
          area={newListedProduct.area}
          onClose={() => {
            setShowShareModal(false);
            navigate("/dashboard");
          }}
        />
      )}
    </div>
  );
};

export default Sell;
