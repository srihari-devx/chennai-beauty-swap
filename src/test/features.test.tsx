import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PriceRangeFilter from "@/components/PriceRangeFilter";
import SalonPartnerBadge from "@/components/SalonPartnerBadge";
import PartnerBadge from "@/components/PartnerBadge";
import ProductCard from "@/components/ProductCard";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  formatBrowserNotificationContent,
  getNotificationTargetUrl,
} from "@/hooks/useNotifications";
import MaintenancePage from "@/components/MaintenancePage";

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as any;
  }
});

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    session: null,
    profile: null,
    isAdmin: false,
    loading: false,
    signOut: async () => {},
    refreshProfile: async () => {},
  }),
}));

describe("PriceRangeFilter", () => {
  it("displays 'All prices' when max limit is uncapped (null)", () => {
    const onChange = vi.fn();
    render(<PriceRangeFilter value={[0, null]} onChange={onChange} max={10000} />);

    expect(screen.getByText("All prices")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Any")).toHaveValue(null);
  });

  it("emits [2000, null] for '₹2K+' so products priced above ₹5000 remain visible", () => {
    const onChange = vi.fn();
    render(<PriceRangeFilter value={[0, null]} onChange={onChange} max={10000} />);

    fireEvent.click(screen.getByRole("button", { name: "₹2K+" }));
    expect(onChange).toHaveBeenCalledWith([2000, null]);
  });

  it("allows custom max prices above 5000 without clamping down", () => {
    const onChange = vi.fn();
    render(<PriceRangeFilter value={[0, null]} onChange={onChange} max={10000} />);

    const maxInput = screen.getByPlaceholderText("Any");
    fireEvent.change(maxInput, { target: { value: "8500" } });
    fireEvent.blur(maxInput);

    expect(onChange).toHaveBeenCalledWith([0, 8500]);
  });

  it("resets max price to uncapped (null) when Max input is cleared", () => {
    const onChange = vi.fn();
    render(<PriceRangeFilter value={[500, 3000]} onChange={onChange} max={10000} />);

    const maxInput = screen.getByPlaceholderText("Any");
    fireEvent.change(maxInput, { target: { value: "" } });
    fireEvent.blur(maxInput);

    expect(onChange).toHaveBeenCalledWith([500, null]);
  });
});

describe("SalonPartnerBadge", () => {
  it("renders 'Verified Salon Partner' and salon name in prominent variant", () => {
    render(<SalonPartnerBadge variant="prominent" salonName="Glow & Co Studio" />);
    expect(screen.getByText("Verified Salon Partner")).toBeInTheDocument();
    expect(screen.getByText("Glow & Co Studio")).toBeInTheDocument();
  });

  it("renders 'Verified Salon Partner' and salon name in card and inline variants", () => {
    const { rerender } = render(<SalonPartnerBadge variant="card" salonName="Luxe Salon" />);
    expect(screen.getByText("Verified Salon Partner")).toBeInTheDocument();
    expect(screen.getByText("Luxe Salon")).toBeInTheDocument();

    rerender(<SalonPartnerBadge variant="inline" salonName="Luxe Salon" />);
    expect(screen.getByText("Verified Salon Partner")).toBeInTheDocument();
    expect(screen.getByText("Luxe Salon")).toBeInTheDocument();
  });
});

describe("ProductCard Verified Salon Partner display", () => {
  const sampleProduct = {
    id: "prod-1",
    brand: "Dyson",
    name: "Airwrap Multi-Styler",
    condition: "opened_once",
    selling_price: 28000,
    original_price: 45900,
    area: "Chennai, Tamil Nadu",
    images: [],
    is_sold: false,
    category: "other",
    seller_id: "salon-seller-1",
  };

  it("renders Verified Salon Partner badge with salon name under the listing", () => {
    render(
      <MemoryRouter>
        <TooltipProvider>
          <ProductCard
            product={sampleProduct}
            sellerBadges={["salon_partner"]}
            salonName="Studio Bloom Salon"
          />
        </TooltipProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Verified Salon Partner")).toBeInTheDocument();
    expect(screen.getByText("Studio Bloom Salon")).toBeInTheDocument();
    expect(screen.getByText("₹28000")).toBeInTheDocument();
  });

  it("does not render Verified Salon Partner badge for non-salon individual sellers", () => {
    render(
      <MemoryRouter>
        <TooltipProvider>
          <ProductCard
            product={sampleProduct}
            sellerBadges={["trusted_seller"]}
          />
        </TooltipProvider>
      </MemoryRouter>
    );

    expect(screen.queryByText("Verified Salon Partner")).not.toBeInTheDocument();
  });

  it("renders Verified Retail Partner badge, store name, and units available under retail listings", () => {
    const retailProduct = {
      ...sampleProduct,
      id: "prod-retail-1",
      units_available: 12,
    };

    render(
      <MemoryRouter>
        <TooltipProvider>
          <ProductCard
            product={retailProduct}
            sellerBadges={["retail_partner"]}
            storeName="Glow Beauty Emporium"
          />
        </TooltipProvider>
      </MemoryRouter>
    );

    expect(screen.getByText("Verified Retail Partner")).toBeInTheDocument();
    expect(screen.getByText("Glow Beauty Emporium")).toBeInTheDocument();
    expect(screen.getByText("12 units available")).toBeInTheDocument();
  });
});

describe("PartnerBadge retail variant", () => {
  it("renders Verified Retail Partner positioning copy in prominent variant", () => {
    render(<PartnerBadge type="retail" variant="prominent" partnerName="Aura Cosmetics Store" />);
    expect(screen.getByText("Verified Retail Partner")).toBeInTheDocument();
    expect(screen.getByText("Aura Cosmetics Store")).toBeInTheDocument();
    expect(screen.getByText(/genuine, authentic stock/i)).toBeInTheDocument();
  });
});

describe("Browser message notifications", () => {
  it("formats chat notifications with Swaptics message title, click instruction, and direct chat URL", () => {
    const content = formatBrowserNotificationContent({
      type: "message",
      title: "New message from Priya",
      message: "You have a new message.",
      related_id: "chat-uuid-123",
    });

    expect(content.title).toBe("You have a message in Swaptics");
    expect(content.body).toContain("Priya");
    expect(content.body).toContain("Click to open the message directly");
    expect(content.url).toBe("/chats/chat-uuid-123");
  });

  it("resolves fallback target URL to /chats when related_id is missing", () => {
    expect(getNotificationTargetUrl({ type: "message", related_id: null })).toBe("/chats");
    expect(getNotificationTargetUrl({ type: "sold", related_id: "prod-1" })).toBe("/product/prod-1");
  });
});

describe("MaintenancePage", () => {
  it("renders a branded scheduled upgrade notice without exposing backend errors", () => {
    render(<MaintenancePage />);
    expect(screen.getByText(/Scheduled Upgrade in Progress/i)).toBeInTheDocument();
    expect(screen.getByText(/polishing things up for you/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Check Again/i })).toBeInTheDocument();
    expect(screen.queryByText(/quota|egress|billing/i)).not.toBeInTheDocument();
  });
});
