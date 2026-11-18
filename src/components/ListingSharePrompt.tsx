import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Share2,
  Copy,
  Check,
  MessageCircle,
  Twitter,
  Facebook,
  Download,
  X,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

interface ListingSharePromptProps {
  productId: string;
  productName: string;
  productBrand: string;
  sellingPrice: number;
  originalPrice: number;
  productImage?: string;
  area?: string;
  onClose: () => void;
}

/**
 * Prompt shown the second a listing goes live.
 * Message: "Your listing is live — share it to find a buyer faster."
 * Generates an instant high-resolution 1080x1080 pre-formatted graphic
 * with 1-tap share, download, WhatsApp, and link copy.
 */
export const ListingSharePrompt = ({
  productId,
  productName,
  productBrand,
  sellingPrice,
  originalPrice,
  productImage,
  area,
  onClose,
}: ListingSharePromptProps) => {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const productUrl = `https://www.swaptics.in/product/${productId}`;
  const discount = originalPrice > sellingPrice
    ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
    : 0;

  const shareText = `🌸 Just listed my ${productBrand} ${productName} for ₹${sellingPrice}${
    discount > 0 ? ` (${discount}% off MRP ₹${originalPrice})` : ""
  } on Swaptics!\n\nCheck it out here: ${productUrl}`;

  // Check Web Share API capability
  useEffect(() => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setCanNativeShare(true);
    }
  }, []);

  // Draw the high-res 1080x1080 share card on the canvas
  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // 1. Soft Luxury Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#fff5f8");
    bgGrad.addColorStop(0.4, "#fdf2f8");
    bgGrad.addColorStop(1, "#f5f3ff");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Decorative gradient circles
    ctx.save();
    ctx.globalAlpha = 0.12;
    const circle1 = ctx.createRadialGradient(160, 160, 20, 160, 160, 260);
    circle1.addColorStop(0, "#ec4899");
    circle1.addColorStop(1, "transparent");
    ctx.fillStyle = circle1;
    ctx.beginPath();
    ctx.arc(160, 160, 260, 0, Math.PI * 2);
    ctx.fill();

    const circle2 = ctx.createRadialGradient(W - 120, H - 160, 30, W - 120, H - 160, 340);
    circle2.addColorStop(0, "#a855f7");
    circle2.addColorStop(1, "transparent");
    ctx.fillStyle = circle2;
    ctx.beginPath();
    ctx.arc(W - 120, H - 160, 340, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Outer Card Border
    ctx.strokeStyle = "rgba(236, 72, 153, 0.2)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(32, 32, W - 64, H - 64, 36);
    ctx.stroke();

    // 3. Top Header Badge: "✨ JUST LISTED ON SWAPTICS"
    const badgeText = "✨ JUST LISTED ON SWAPTICS";
    ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const badgeWidth = ctx.measureText(badgeText).width + 56;
    const badgeHeight = 52;
    const badgeX = (W - badgeWidth) / 2;
    const badgeY = 70;

    // Badge shadow & background
    ctx.save();
    ctx.shadowColor = "rgba(236, 72, 153, 0.25)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeWidth, badgeY + badgeHeight);
    badgeGrad.addColorStop(0, "#e11d48");
    badgeGrad.addColorStop(0.5, "#ec4899");
    badgeGrad.addColorStop(1, "#9333ea");
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 26);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, W / 2, badgeY + badgeHeight / 2);

    // 4. Product Image or Placeholder
    const imgSize = 420;
    const imgX = (W - imgSize) / 2;
    const imgY = 160;

    const renderTextContent = () => {
      // Content container below image
      const textStartY = imgY + imgSize + 40;

      // Brand
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#ec4899";
      ctx.font = "700 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(productBrand.toUpperCase(), W / 2, textStartY);

      // Product Name
      ctx.fillStyle = "#18181b";
      ctx.font = "bold 44px 'Playfair Display', Georgia, serif";
      const nameLines = wrapText(ctx, productName, W - 160, 2);
      nameLines.forEach((line, i) => {
        ctx.fillText(line, W / 2, textStartY + 50 + i * 50);
      });

      const priceY = textStartY + 50 + nameLines.length * 50 + 20;

      // Price Row
      ctx.fillStyle = "#e11d48";
      ctx.font = "bold 56px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const sellingText = `₹${sellingPrice}`;
      ctx.fillText(sellingText, W / 2, priceY + 45);

      // Original Price + Discount Badge
      if (originalPrice > sellingPrice) {
        ctx.font = "500 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillStyle = "#71717a";
        const origText = `MRP ₹${originalPrice}`;
        const origWidth = ctx.measureText(origText).width;
        const origX = W / 2 - origWidth / 2;
        const origY = priceY + 95;
        ctx.fillText(origText, W / 2, origY);

        // Strikethrough
        ctx.strokeStyle = "#a1a1aa";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(origX, origY - 9);
        ctx.lineTo(origX + origWidth, origY - 9);
        ctx.stroke();

        if (discount > 0) {
          const discText = `${discount}% OFF`;
          ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          const discW = ctx.measureText(discText).width + 28;
          const discH = 36;
          const discX = (W - discW) / 2;
          const discY = origY + 16;
          ctx.fillStyle = "#dcfce7";
          ctx.beginPath();
          ctx.roundRect(discX, discY, discW, discH, 18);
          ctx.fill();
          ctx.fillStyle = "#15803d";
          ctx.fillText(discText, W / 2, discY + 25);
        }
      }

      // 5. Footer: Location & Swaptics URL
      const footerY = H - 95;
      ctx.strokeStyle = "rgba(0,0,0,0.06)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(120, footerY - 25);
      ctx.lineTo(W - 120, footerY - 25);
      ctx.stroke();

      ctx.fillStyle = "#71717a";
      ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const locationText = area ? `📍 ${area} • ` : "";
      ctx.fillText(`${locationText}India's Hyperlocal Beauty Marketplace`, W / 2, footerY + 5);

      ctx.fillStyle = "#9333ea";
      ctx.font = "bold 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("www.swaptics.in", W / 2, footerY + 40);
    };

    if (productImage) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.12)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 8;

        // Image rounded clip
        ctx.beginPath();
        ctx.roundRect(imgX, imgY, imgSize, imgSize, 32);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.clip();

        // Draw image covering square
        const aspect = img.width / img.height;
        let sWidth = img.width;
        let sHeight = img.height;
        let sx = 0;
        let sy = 0;

        if (aspect > 1) {
          sWidth = img.height;
          sx = (img.width - sWidth) / 2;
        } else {
          sHeight = img.width;
          sy = (img.height - sHeight) / 2;
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, imgX, imgY, imgSize, imgSize);
        ctx.restore();

        // Image border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(imgX, imgY, imgSize, imgSize, 32);
        ctx.stroke();

        renderTextContent();
      };

      img.onerror = () => {
        // Fallback placeholder container
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(imgX, imgY, imgSize, imgSize, 32);
        ctx.fillStyle = "#fce7f3";
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = "#ec4899";
        ctx.font = "72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("💄", W / 2, imgY + imgSize / 2);

        renderTextContent();
      };

      img.src = productImage;
    } else {
      // No image fallback
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgSize, imgSize, 32);
      ctx.fillStyle = "#fce7f3";
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#ec4899";
      ctx.font = "72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💄", W / 2, imgY + imgSize / 2);

      renderTextContent();
    }
  }, [productName, productBrand, sellingPrice, originalPrice, discount, productImage, area]);

  useEffect(() => {
    drawCard();
  }, [drawCard]);

  // Convert canvas to a File for native sharing or downloading
  const getCanvasFile = async (): Promise<File | null> => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        const file = new File([blob], `swaptics-${productId}.png`, { type: "image/png" });
        resolve(file);
      }, "image/png");
    });
  };

  // 1-Tap native share (Instagram Stories, WhatsApp, AirDrop, etc.)
  const handleNativeShare = async () => {
    setSharing(true);
    try {
      const file = await getCanvasFile();
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${productBrand} ${productName} on Swaptics`,
          text: shareText,
          url: productUrl,
          files: [file],
        });
        toast.success("Shared successfully! 🎉");
      } else if (navigator.share) {
        await navigator.share({
          title: `${productBrand} ${productName} on Swaptics`,
          text: shareText,
          url: productUrl,
        });
        toast.success("Shared successfully! 🎉");
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        toast.error("Sharing failed. You can copy the link or download the image.");
      }
    } finally {
      setSharing(false);
    }
  };

  // 1-Tap download of the graphic
  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setDownloading(true);
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `swaptics-${productBrand.toLowerCase()}-${productName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "-")}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success("Graphic downloaded! Post it on Instagram, WhatsApp, or Facebook 🎉");
    } catch {
      toast.error("Failed to download graphic");
    } finally {
      setDownloading(false);
    }
  };

  // 1-Tap copy link
  const handleCopyLink = () => {
    navigator.clipboard.writeText(productUrl);
    setCopied(true);
    toast.success("Listing link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const encodedShareText = encodeURIComponent(shareText);
  const encodedProductUrl = encodeURIComponent(productUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fade-in overflow-y-auto">
      <div className="relative bg-card rounded-3xl border border-border shadow-2xl max-w-lg w-full my-6 overflow-hidden">
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-background/80 backdrop-blur-sm border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Body */}
        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="text-center pt-2">
            <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 font-bold text-xs px-3.5 py-1.5 rounded-full mb-3 border border-pink-200">
              <Sparkles className="w-3.5 h-3.5 text-pink-600" />
              Listing Live & Verified
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight leading-snug">
              Your listing is live — share it to find a buyer faster.
            </h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Every listing shared outside the platform is a free awareness touchpoint that brings buyers straight to you!
            </p>
          </div>

          {/* Pre-formatted Graphic Preview (Canvas) */}
          <div className="relative rounded-2xl overflow-hidden border border-border shadow-card bg-muted/30">
            <canvas
              ref={canvasRef}
              className="w-full h-auto block"
              style={{ maxHeight: "340px", objectFit: "contain" }}
            />
            <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-md">
              1080 × 1080 HD Post Card
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-2.5">
            {canNativeShare && (
              <Button
                onClick={handleNativeShare}
                disabled={sharing}
                size="lg"
                className="w-full gradient-cta border-0 text-white rounded-xl shadow-beauty gap-2 font-semibold text-sm"
              >
                <Share2 className="w-4 h-4" />
                {sharing ? "Opening Share Menu..." : "One-Tap Share Graphic & Link"}
              </Button>
            )}

            <Button
              onClick={handleDownload}
              disabled={downloading}
              size="lg"
              variant={canNativeShare ? "outline" : "default"}
              className={`w-full rounded-xl gap-2 font-semibold text-sm ${
                !canNativeShare ? "gradient-cta border-0 text-white shadow-beauty" : "border-primary/30 hover:bg-primary/5 text-foreground"
              }`}
            >
              <Download className="w-4 h-4 text-primary" />
              {downloading ? "Preparing Graphic..." : "Download Free Share Graphic"}
            </Button>
          </div>

          {/* Direct Social 1-Tap Channels */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2.5 text-center">
              Quick Share Channels
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* WhatsApp */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-xl border-green-200 bg-green-50/60 hover:bg-green-100/80 text-green-700 hover:text-green-800 text-xs gap-1.5 h-10"
              >
                <a
                  href={`https://api.whatsapp.com/send?text=${encodedShareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="w-4 h-4 text-green-600" /> WhatsApp
                </a>
              </Button>

              {/* Twitter / X */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-xl border-sky-200 bg-sky-50/60 hover:bg-sky-100/80 text-sky-700 hover:text-sky-800 text-xs gap-1.5 h-10"
              >
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodedShareText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Twitter className="w-4 h-4 text-sky-600" /> Post
                </a>
              </Button>

              {/* Facebook */}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-xl border-blue-200 bg-blue-50/60 hover:bg-blue-100/80 text-blue-700 hover:text-blue-800 text-xs gap-1.5 h-10"
              >
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedProductUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Facebook className="w-4 h-4 text-blue-600" /> Facebook
                </a>
              </Button>

              {/* Copy Link */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="rounded-xl border-border hover:bg-muted text-xs gap-1.5 h-10"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onClose();
                navigate("/dashboard");
              }}
              className="text-muted-foreground hover:text-foreground text-xs"
            >
              Go to Dashboard
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onClose();
                navigate(`/product/${productId}`);
              }}
              className="text-xs rounded-xl gap-1.5 text-primary border-primary/30 hover:bg-primary/5"
            >
              View Listing <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

/** Helper to wrap text into lines on a canvas */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number = 2
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = words[0] || "";

  for (let i = 1; i < words.length; i++) {
    const testLine = currentLine + " " + words[i];
    if (ctx.measureText(testLine).width > maxWidth) {
      lines.push(currentLine);
      currentLine = words[i];
      if (lines.length === maxLines - 1) {
        break;
      }
    } else {
      currentLine = testLine;
    }
  }

  // If there are leftover words on the last line, append ellipsis if needed
  if (lines.length < maxLines) {
    lines.push(currentLine);
  } else {
    // Truncate last line with ellipsis if too wide
    let last = lines[lines.length - 1];
    while (ctx.measureText(last + "...").width > maxWidth && last.length > 0) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = last + "...";
  }

  return lines;
}

export default ListingSharePrompt;

