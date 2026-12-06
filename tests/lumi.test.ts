import { describe, expect, it } from "vitest";
import { isApprovedDestination, pickLink, marketFromCountry, type LinkRow } from "../src/lib/redirect";
import { can, canSetProductStatus } from "../src/lib/rbac";
import { slugify, formatPrice } from "../src/lib/utils";
import { AMAZON_IN_STORE_ID, buildAmazonAffiliateUrl, extractAsin } from "../src/lib/amazon";

const link = (o: Partial<LinkRow>): LinkRow => ({ id: "1", market: "IN", destination_url: "https://a.com/x", is_primary: false, active: true, status: "ok", ...o });

describe("affiliate redirect safety", () => {
  const approved = ["https://www.amazon.in/dp/B0?tag=lumi-21"];
  it("accepts a stored https destination", () => expect(isApprovedDestination(approved[0], approved)).toBe(true));
  it("rejects a URL that is not stored (open redirect)", () => expect(isApprovedDestination("https://evil.com", approved)).toBe(false));
  it("rejects http, javascript and credentials URLs", () => {
    for (const u of ["http://x.com", "javascript:alert(1)", "https://user:pw@x.com"]) expect(isApprovedDestination(u, [u])).toBe(false);
  });
  it("rejects garbage", () => expect(isApprovedDestination("not a url", ["not a url"])).toBe(false));
});

describe("market-aware link selection", () => {
  it("prefers the matching market", () => expect(pickLink([link({ id: "us", market: "US" }), link({ id: "in" })], "IN")?.id).toBe("in"));
  it("falls back to another market when none match", () => expect(pickLink([link({ id: "us", market: "US" })], "IN")?.id).toBe("us"));
  it("skips broken and inactive links", () => expect(pickLink([link({ status: "broken" }), link({ active: false })], "IN")).toBeNull());
  it("prefers primary", () => expect(pickLink([link({ id: "a" }), link({ id: "b", is_primary: true })], "IN")?.id).toBe("b"));
  it("maps countries to markets", () => { expect(marketFromCountry("US")).toBe("US"); expect(marketFromCountry("IN")).toBe("IN"); expect(marketFromCountry(null)).toBe("IN"); });
});

describe("role permissions", () => {
  it("viewer is read only", () => { expect(can("viewer", "products.edit")).toBe(false); expect(can("viewer", "analytics.read")).toBe(true); });
  it("editor cannot approve, publish or manage staff", () => { expect(can("editor", "products.approve")).toBe(false); expect(can("editor", "staff.manage")).toBe(false); expect(canSetProductStatus("editor", "published")).toBe(false); expect(canSetProductStatus("editor", "draft")).toBe(true); });
  it("only owner manages staff, sources and audit", () => { for (const p of ["staff.manage", "affiliate.sources", "audit.read"] as const) { expect(can("owner", p)).toBe(true); expect(can("admin", p)).toBe(false); } });
  it("admin can publish", () => expect(canSetProductStatus("admin", "published")).toBe(true));
  it("no role means no access", () => expect(can(null, "products.read")).toBe(false));
});

describe("helpers", () => {
  it("slugify", () => expect(slugify("Kitchen & Home: 1200ml Tumbler!")).toBe("kitchen-and-home-1200ml-tumbler"));
  it("price needs a currency and never invents one", () => { expect(formatPrice(null, "INR")).toBeNull(); expect(formatPrice(10, null)).toBeNull(); expect(formatPrice(499, "INR")).toContain("499"); });
});

describe("amazon affiliate link builder", () => {
  it("extracts ASIN from URLs and raw ASINs", () => {
    expect(extractAsin("https://www.amazon.in/House-Quirk-Tumbler/dp/B0DF8X9Y2Z/ref=sr_1_1")).toBe("B0DF8X9Y2Z");
    expect(extractAsin("b0df8x9y2z")).toBe("B0DF8X9Y2Z");
    expect(extractAsin("https://example.com/nope")).toBeNull();
  });
  it("builds tagged amazon.in URLs with Store ID lumifinds084-21", () => {
    expect(AMAZON_IN_STORE_ID).toBe("lumifinds084-21");
    expect(buildAmazonAffiliateUrl("https://www.amazon.in/dp/B0DF8X9Y2Z?th=1")).toBe("https://www.amazon.in/dp/B0DF8X9Y2Z?tag=lumifinds084-21");
    expect(buildAmazonAffiliateUrl("B0DF8X9Y2Z")).toBe("https://www.amazon.in/dp/B0DF8X9Y2Z?tag=lumifinds084-21");
    expect(buildAmazonAffiliateUrl("https://evil.com/dp/B0DF8X9Y2Z")).not.toContain("evil.com");
    expect(buildAmazonAffiliateUrl("https://evil.com/product")).toBeNull();
  });
});
