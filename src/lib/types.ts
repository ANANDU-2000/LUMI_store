export interface Category {
  id: string; parent_id: string | null; name: string; slug: string; description: string | null;
  cover_image_url: string | null; icon: string | null; seo_title: string | null; seo_description: string | null;
  position: number; visible: boolean; featured: boolean;
}
export interface Product {
  id: string; name: string; slug: string; short_description: string | null; full_description: string | null;
  main_image_url: string | null; video_url: string | null; category_id: string | null; subcategory_id: string | null;
  brand: string | null; specifications: Record<string, string>; benefits: string[]; limitations: string[];
  pros: string[]; cons: string[]; target_audience: string | null; country_availability: ("IN" | "US")[];
  currency: string | null; original_retailer: string | null; retailer_product_url: string | null;
  affiliate_disclosure: string | null; last_verified_at: string | null; price: number | null; previous_price: number | null;
  price_verified: boolean; status: string; featured: boolean; trending: boolean; seo_title: string | null;
  seo_description: string | null; published_at: string | null; updated_at: string;
}
export interface HomepageSection {
  id: string; key: string; title: string; subtitle: string | null; kind: string; enabled: boolean;
  position: number; show_desktop: boolean; show_mobile: boolean; variant: string;
}
