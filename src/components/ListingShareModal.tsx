import { useState, useRef, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MessageCircle, Twitter, Facebook, Instagram, Copy, Check, Download, Share2, X, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface ListingShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: {
    name: string;
    brand: string;
    selling_price: number;
    original_price: number;
    category: string;
    imageUrl: string;
    area: string;
  };
}

const ListingShareModal = ({ open, onOpenChange, product }: ListingShareModalProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [graphicUrl, setGraphicUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(true);

  const discount = Math.round(
    ((product.original_price - product.selling_price) / product.original_price) * 100
  );

  const productUrl = `https://www.swaptics.in/browse`;
  const shareText = `🌸 Just listed on Swaptics!\n\n${product.brand} ${product.name}\n💰 ₹${product.selling_price} (${discount}% off)\n📍 ${product.area}\n\nGrab it before someone else does 👇\n${productUrl}`;

  // Generate share graphic on canvas
  const generateGraphic = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setGenerating(true);

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // ─── Background gradient ───
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#FDF2F8");
    bgGrad.addColorStop(0.5, "#FCE7F3");
    bgGrad.addColorStop(1, "#F3E8FF");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle pattern dots
    ctx.fillStyle = "rgba(219, 39, 119, 0.04)";
    for (let x = 0; x < W; x += 40) {
      for (let y = 0; y < H; y += 40) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ─── Top accent bar ───
    const accentGrad = ctx.createLinearGradient(0, 0, W, 0);
    accentGrad.addColorStop(0, "#DB2777");
    accentGrad.addColorStop(1, "#9333EA");
    ctx.fillStyle = accentGrad;
    ctx.fillRect(0, 0, W, 8);

    // ─── "Just Listed on Swaptics" header ───
    ctx.fillStyle = "#DB2777";
    ctx.font = "bold 36px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ JUST LISTED ON SWAPTICS ✨", W / 2, 70);

    // ─── Product image area ───
    const imgSize = 480;
    const imgX = (W - imgSize) / 2;
    const imgY = 110;
    const imgRadius = 28;

    // Shadow behind image
    ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;

    // Rounded rect clip for image
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgSize, imgSize, imgRadius);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.shadowColor = "transparent";

    // Try loading product image
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = product.imageUrl;
      });

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgSize, imgSize, imgRadius);
      ctx.clip();
      // Cover fit
      const aspect = img.width / img.height;
      let drawW = imgSize,
        drawH = imgSize;
      if (aspect > 1) {
        drawH = imgSize;
        drawW = imgSize * aspect;
      } else {
        drawW = imgSize;
        drawH = imgSize / aspect;
      }
      const drawX = imgX + (imgSize - drawW) / 2;
      const drawY = imgY + (imgSize - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch {
      // Fallback: show category emoji placeholder
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgSize, imgSize, imgRadius);
      ctx.clip();
      ctx.fillStyle = "#F9FAFB";
      ctx.fillRect(imgX, imgY, imgSize, imgSize);
      ctx.font = "120px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🌸", imgX + imgSize / 2, imgY + imgSize / 2);
      ctx.restore();
    }

    // ─── Discount badge (top-right of image) ───
    if (discount > 0) {
      const badgeX = imgX + imgSize - 30;
      const badgeY = imgY + 30;
      const badgeR = 42;
      const badgeGrad = ctx.createRadialGradient(badgeX, badgeY, 0, badgeX, badgeY, badgeR);
      badgeGrad.addColorStop(0, "#EF4444");
      badgeGrad.addColorStop(1, "#DC2626");
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = badgeGrad;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 22px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${discount}%`, badgeX, badgeY - 6);
      ctx.font = "bold 14px 'DM Sans', sans-serif";
      ctx.fillText("OFF", badgeX, badgeY + 14);
    }

    // ─── Product info below image ───
    const infoY = imgY + imgSize + 50;

    // Brand
    ctx.fillStyle = "#9333EA";
    ctx.font = "bold 30px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(product.brand.toUpperCase(), W / 2, infoY);

    // Product name (truncated)
    ctx.fillStyle = "#1F2937";
    ctx.font = "600 40px 'DM Sans', sans-serif";
    const displayName =
      product.name.length > 30 ? product.name.slice(0, 28) + "…" : product.name;
    ctx.fillText(displayName, W / 2, infoY + 46);

    // Price line
    const priceY = infoY + 110;
    // Selling price
    ctx.fillStyle = "#DB2777";
    ctx.font = "bold 52px 'DM Sans', sans-serif";
    const sellingText = `₹${product.selling_price}`;
    ctx.fillText(sellingText, W / 2 - 60, priceY);

    // Original price (struck)
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "32px 'DM Sans', sans-serif";
    const originalText = `₹${product.original_price}`;
    const origMetrics = ctx.measureText(originalText);
    const origX = W / 2 + 80;
    ctx.fillText(originalText, origX, priceY + 8);
    // Strikethrough line
    ctx.strokeStyle = "#9CA3AF";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(origX - origMetrics.width / 2, priceY + 16);
    ctx.lineTo(origX + origMetrics.width / 2, priceY + 16);
    ctx.stroke();

    // Location
    ctx.fillStyle = "#6B7280";
    ctx.font = "28px 'DM Sans', sans-serif";
    ctx.fillText(`📍 ${product.area}`, W / 2, priceY + 60);

    // ─── Bottom CTA bar ───
    const ctaY = H - 120;
    const ctaGrad = ctx.createLinearGradient(0, ctaY, W, ctaY);
    ctaGrad.addColorStop(0, "#DB2777");
    ctaGrad.addColorStop(1, "#9333EA");
    ctx.fillStyle = ctaGrad;

    // Rounded bottom CTA pill
    const ctaPadX = 60;
    const ctaW = W - ctaPadX * 2;
    const ctaH = 72;
    const ctaXStart = ctaPadX;
    ctx.beginPath();
    ctx.roundRect(ctaXStart, ctaY, ctaW, ctaH, 36);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 30px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Shop on swaptics.in →", W / 2, ctaY + ctaH / 2);

    // ─── Bottom brand watermark ───
    ctx.fillStyle = "rgba(147, 51, 234, 0.15)";
    ctx.font = "bold 18px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("swaptics.in", W / 2, H - 20);

    // Export to URL
    const url = canvas.toDataURL("image/png");
    setGraphicUrl(url);
    setGenerating(false);
  }, [product, discount]);

  useEffect(() => {
    if (open) {
      // Small delay for dialog to mount
      const t = setTimeout(generateGraphic, 200);
      return () => clearTimeout(t);
    }
  }, [open, generateGraphic]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      toast.success("Share text copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDownload = () => {
    if (!graphicUrl) return;
    const link = document.createElement("a");
    link.download = `swaptics-${product.brand}-${product.name}.png`.replace(/\s+/g, "-").toLowerCase();
    link.href = graphicUrl;
    link.click();
    toast.success("Graphic downloaded — share it anywhere! 🎉");
  };

  const encodedShareText = encodeURIComponent(shareText);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader className="text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mb-3 shadow-lg shadow-pink-500/20">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <DialogTitle className="font-display text-xl">
            Your listing is live! 🎉
          </DialogTitle>
          <DialogDescription className="text-sm">
            Share it to find a buyer faster. Every share helps!
          </DialogDescription>
        </DialogHeader>

        {/* Share graphic preview */}
        <div className="relative mt-2">
          <canvas ref={canvasRef} className="hidden" />
          {graphicUrl ? (
            <div className="rounded-xl overflow-hidden border border-border shadow-md">
              <img
                src={graphicUrl}
                alt="Share graphic"
                className="w-full h-auto"
              />
            </div>
          ) : (
            <div className="h-64 rounded-xl border border-border flex items-center justify-center bg-muted/30">
              <div className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 rounded-full border-3 border-primary border-t-transparent animate-spin" />
                <span className="text-xs text-muted-foreground">
                  Creating your share graphic…
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Download graphic */}
        <Button
          onClick={handleDownload}
          disabled={!graphicUrl}
          className="w-full gradient-cta border-0 text-white rounded-xl gap-2 font-semibold shadow-md shadow-primary/20"
          size="lg"
        >
          <Download className="w-4 h-4" />
          Download Graphic
        </Button>

        {/* Share buttons */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground text-center tracking-wide uppercase">
            Or share directly
          </p>
          <div className="grid grid-cols-2 gap-2">
            {/* WhatsApp */}
            <Button
              size="sm"
              variant="outline"
              asChild
              className="rounded-xl border-border hover:bg-green-50 hover:text-green-600 hover:border-green-200 gap-2 h-11"
            >
              <a
                href={`https://api.whatsapp.com/send?text=${encodedShareText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </Button>

            {/* Twitter/X */}
            <Button
              size="sm"
              variant="outline"
              asChild
              className="rounded-xl border-border hover:bg-sky-50 hover:text-sky-500 hover:border-sky-200 gap-2 h-11"
            >
              <a
                href={`https://twitter.com/intent/tweet?text=${encodedShareText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Twitter className="w-4 h-4" />
                Twitter / X
              </a>
            </Button>

            {/* Facebook */}
            <Button
              size="sm"
              variant="outline"
              asChild
              className="rounded-xl border-border hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 gap-2 h-11"
            >
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productUrl)}&quote=${encodedShareText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Facebook className="w-4 h-4" />
                Facebook
              </a>
            </Button>

            {/* Instagram — copy text for stories */}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                handleCopyLink();
                toast.success("Text copied — paste it in your Instagram story!");
              }}
              className="rounded-xl border-border hover:bg-pink-50 hover:text-pink-500 hover:border-pink-200 gap-2 h-11"
            >
              <Instagram className="w-4 h-4" />
              Instagram
            </Button>
          </div>
        </div>

        {/* Copy link fallback */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopyLink}
          className="w-full rounded-xl text-muted-foreground hover:text-foreground gap-2"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-500" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
          {copied ? "Copied!" : "Copy share text"}
        </Button>

        <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
          Download the graphic and share it on any platform.<br />
          Every share is a free awareness touchpoint for your listing!
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default ListingShareModal;
