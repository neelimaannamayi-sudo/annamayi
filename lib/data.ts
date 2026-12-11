// Shared types and fixed lists. Products and kitchens live in MySQL (see lib/catalog.ts).

export type Diet = "veg" | "nonveg" | "egg";

/**
 * One size of a product. `inStock` is the kitchen's on/off switch; `stock` is an optional
 * count of how many can still be sold (null/undefined = no limit).
 */
export type Variant = { id: string; label: string; price: number; mrp: number; inStock?: boolean; stock?: number | null };

/** Most of one size a customer can put in the cart. */
export const MAX_QTY = 20;

export const isAvailable = (v: Variant) => v.inStock !== false && (v.stock == null || v.stock > 0);

export const maxQty = (v: Variant) => (!isAvailable(v) ? 0 : v.stock == null ? MAX_QTY : Math.min(MAX_QTY, v.stock));

/** "Only 3 left" style hint, when a count is set and running low. */
export const lowStock = (v: Variant, under = 10) => (isAvailable(v) && v.stock != null && v.stock <= under ? v.stock : null);

export type BrandSummary = {
  slug: string; kitchen: string; city: string; verified: boolean; pincode: string;
  /** Kitchen's own cart terms (null = site default). */
  terms?: { freeAbove: number | null; packPrice: number | null; discAbove: number | null; discPct: number | null };
};

export type Product = {
  id?: number;
  slug: string;
  name: string;
  localName?: string;
  chef: string;
  category: string;
  region: string;
  diet: Diet;
  spice: 0 | 1 | 2 | 3;
  variants: Variant[];
  rating: number;
  reviews: number;
  shelfLife: string;
  madeToOrder: boolean;
  dispatchDays: number;
  tags: string[];
  blurb: string;
  ingredients: string;
  storage: string;
  createdAt: string;
  tone: Tone;
  brand?: BrandSummary;
  image?: string | null;
  status?: "draft" | "pending" | "live" | "rejected";
};

export type Tone = "chilli" | "turmeric" | "leaf" | "ink" | "clay" | "plum";

export type Chef = {
  id?: number;
  slug: string;
  name: string;
  kitchen: string;
  city: string;
  region: string;
  since: number;
  rating: number;
  orders: number;
  verified: boolean;
  story: string;
  speciality: string;
  initials: string;
  /** Pickup pincode for couriers and hyperlocal riders. */
  pincode: string;
};

/** `live` categories are on sale now; the rest show as "Coming soon". */
export type Category = { slug: string; name: string; note: string; tone: Tone; live: boolean };

export const categories: Category[] = [
  { slug: "pickles", name: "Pickles", note: "Andhra-style, oil-sealed", tone: "chilli", live: true },
  { slug: "cookies", name: "Cookies", note: "Baked fresh in small trays", tone: "turmeric", live: true },
  { slug: "podis-masalas", name: "Podis & Masalas", note: "Stone-ground in small lots", tone: "turmeric", live: false },
  { slug: "sweets", name: "Sweets", note: "Ghee, jaggery, patience", tone: "plum", live: false },
  { slug: "snacks", name: "Snacks", note: "For the 4 pm chai", tone: "clay", live: false },
  { slug: "bakes", name: "Cakes & Bakes", note: "Small-oven cakes and breads", tone: "turmeric", live: false },
  { slug: "millets-health", name: "Millets & Health", note: "Grandmother-approved", tone: "leaf", live: false },
  { slug: "ready-meals", name: "Ready Meals", note: "Cooked today, at your door", tone: "leaf", live: false },
  { slug: "festive", name: "Festive Boxes", note: "Gifting, done properly", tone: "ink", live: false },
];

export const liveCategories = categories.filter((c) => c.live);
export const comingSoonCategories = categories.filter((c) => !c.live);
export const isLiveCategory = (slug: string) => liveCategories.some((c) => c.slug === slug);

export const regions = ["Andhra", "Telangana", "Tamil Nadu", "Kerala", "Karnataka", "Punjab", "Bengal", "Gujarat", "Maharashtra", "Rajasthan"];

export const tagLabels: Record<string, string> = {
  "no-preservatives": "No preservatives",
  "cold-pressed-oil": "Cold-pressed oil",
  "made-to-order": "Made to order",
  "mustard-oil": "Mustard oil",
  seasonal: "Seasonal",
  limited: "Limited batch",
  "no-onion-garlic": "No onion-garlic",
  "stone-ground": "Stone-ground",
  "kid-friendly": "Kid-friendly",
  "whole-spice": "Whole spice",
  "desi-ghee": "Desi ghee",
  winter: "Winter special",
  "same-day": "Same-day delivery",
  "coconut-oil": "Coconut oil",
  vegan: "Vegan",
  diwali: "Diwali",
  roasted: "Roasted, not fried",
  jain: "Jain-friendly",
  festive: "Festive",
  "sunday-special": "Sunday special",
  "refined-sugar-free": "No refined sugar",
  millet: "Millet",
  eggless: "Eggless",
  sprouted: "Sprouted",
  "gluten-free": "Gluten-free",
  "no-added-sugar": "No added sugar",
  gift: "Gift-ready",
};

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);

export const lowestPrice = (p: Product) => Math.min(...p.variants.map((x) => x.price));
export const discountPct = (variant: Variant) =>
  variant.mrp > variant.price ? Math.round(((variant.mrp - variant.price) / variant.mrp) * 100) : 0;
