import { Sparkles, RefreshCw, Instagram, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const MaintenancePage = () => {
  return (
    <div className="min-h-screen gradient-hero flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle decorative blurs matching Swaptics theme */}
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-lavender/60 blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg bg-card/95 backdrop-blur-md border border-border rounded-3xl shadow-beauty p-8 sm:p-10 text-center relative z-10 animate-fade-in">
        {/* Swaptics Logo */}
        <div className="flex justify-center mb-3">
          <picture>
            <source srcSet="/logo.webp" type="image/webp" />
            <img
              src="/logo-fallback.png"
              alt="Swaptics"
              className="h-24 w-auto object-contain"
            />
          </picture>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-primary rounded-full px-3.5 py-1 text-xs font-semibold mb-5">
          <Sparkles className="w-3.5 h-3.5" />
          Scheduled Upgrade in Progress
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-3 leading-snug">
          We&apos;re polishing things up for you
        </h1>

        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
          Swaptics is undergoing a brief scheduled upgrade to make browsing, chatting, and swapping beauty products even faster. Your listings, chats, and account details are completely safe — please check back shortly!
        </p>

        {/* Reassurance callout */}
        <div className="flex items-center justify-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 rounded-xl px-4 py-2.5 mb-6">
          <ShieldCheck className="w-4 h-4 flex-shrink-0" />
          <span>All accounts, listings, and messages are safely preserved.</span>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
          <Button
            type="button"
            onClick={() => window.location.reload()}
            className="gradient-cta border-0 text-primary-foreground rounded-xl px-6 shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Check Again
          </Button>
          <Button
            type="button"
            variant="outline"
            asChild
            className="rounded-xl border-primary/30 hover:bg-primary/5"
          >
            <a
              href="https://instagram.com/swaptics.beauty"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram className="w-4 h-4" />
              Follow @swaptics.beauty
            </a>
          </Button>
        </div>

        {/* Support email */}
        <div className="pt-4 border-t border-border/70 text-xs text-muted-foreground flex items-center justify-center gap-1.5">
          <Mail className="w-3.5 h-3.5 text-primary" />
          <span>Need help? Reach us at</span>
          <a
            href="mailto:support@swaptics.in"
            className="text-primary font-medium hover:underline"
          >
            support@swaptics.in
          </a>
        </div>
      </div>
    </div>
  );
};

export default MaintenancePage;
