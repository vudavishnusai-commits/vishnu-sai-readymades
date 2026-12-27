export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  image_url: string;
  display_order: number;
  is_featured: boolean;
  badge: string | null;
  product_count?: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  category_slug: string;
  category_name?: string;
  price: number;
  original_price: number | null;
  description: string;
  fabric: string;
  fit: string;
  care_info: string;
  sizes: string[];
  colors: ProductColor[];
  images: string[];
  stock_status: StockStatus;
  stock_count: number;
  is_new_arrival: boolean;
  is_trending: boolean;
  is_bestseller: boolean;
  is_featured_offer: boolean;
  model_preset: "blazer" | "shirt" | "kurta" | "denim" | "hoodie" | "trousers";
  inquiry_count: number;
  wishlist_count: number;
  views_count: number;
  created_at: string;
  updated_at: string;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  eyebrow: string;
  cta_label: string;
  cta_href: string;
  image_url: string;
  is_active: boolean;
  display_order: number;
}

export interface Offer {
  id: number;
  title: string;
  code: string;
  description: string;
  discount_label: string;
  valid_until: string;
  is_active: boolean;
  image_url: string;
  category_slug: string | null;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  city: string;
  state: string;
  country: string;
  address_line1: string;
  address_line2: string;
  landmark: string;
  phone_display: string;
  phone_raw: string;
  whatsapp_raw: string;
  email: string;
  opening_hours: string;
  maps_embed_url: string;
  maps_directions_url: string;
  instagram_url: string;
  hero_heading: string;
  hero_tagline: string;
  intro_enabled: boolean;
  about_story: string;
  updated_at: string;
}

export interface Testimonial {
  id: number;
  author: string;
  location: string;
  rating: number;
  quote: string;
  is_active: boolean;
  created_at: string;
}

export interface EnquiryRecord {
  id: number;
  product_id: number | null;
  product_name: string;
  enquiry_type:
    | "whatsapp_product"
    | "whatsapp_bag"
    | "whatsapp_wishlist"
    | "phone_call"
    | "store_visit";
  selected_size: string | null;
  selected_color: string | null;
  quantity: number;
  estimated_total: number;
  items_json: string | null;
  customer_note: string | null;
  created_at: string;
}

export interface WishlistItem {
  productId: number;
  slug: string;
  name: string;
  price: number;
  original_price: number | null;
  image: string;
  category_slug: string;
  sizes: string[];
  colors: ProductColor[];
  stock_status: StockStatus;
  addedAt: string;
}

export interface BagItem {
  key: string; // productId::size::color
  productId: number;
  slug: string;
  name: string;
  price: number;
  original_price: number | null;
  image: string;
  size: string;
  color: string;
  colorHex: string;
  quantity: number;
  stock_status: StockStatus;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface AdminStats {
  totalProducts: number;
  totalCategories: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalEnquiries: number;
  whatsappEnquiries: number;
  phoneClicks: number;
  visitClicks: number;
  activeOffers: number;
  popularProducts: Array<{
    id: number;
    slug: string;
    name: string;
    category_slug: string;
    image: string;
    price: number;
    inquiry_count: number;
    views_count: number;
    wishlist_count: number;
    stock_status: StockStatus;
  }>;
  recentEnquiries: EnquiryRecord[];
  categoryBreakdown: Array<{
    slug: string;
    name: string;
    count: number;
    enquiries: number;
  }>;
}
