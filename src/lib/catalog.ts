import headphones from "@/assets/headphones.jpg.asset.json";
import earbuds from "@/assets/earbuds.jpg.asset.json";
import watch from "@/assets/watch.jpg.asset.json";
import speaker from "@/assets/speaker.jpg.asset.json";

export type Product = { id: string; name: string; category: string; subcategory?: string; price: number; originalPrice?: number; image: string; tag: string; rating: string; description: string; features: string[]; colors: string[] };
export const categoryGroups = [
  { label: "Phones", subcategories: ["Xiaomi", "Samsung", "iPhone", "Huawei", "Google Pixel", "OnePlus", "OPPO", "vivo", "TECNO", "Infinix", "HONOR", "Motorola", "Nokia", "realme"] },
  { label: "PCs & Laptops", subcategories: ["HP", "Dell", "Lenovo", "MacBook", "ASUS", "Acer", "MSI", "Microsoft Surface", "Samsung", "Huawei"] },
  { label: "Accessories", subcategories: ["Headsets", "Earphones", "Gamepads", "Wearables", "Chargers & Cables", "Power Banks", "Cases & Covers", "Screen Protectors", "Keyboards", "Mice", "Storage", "Hubs & Adapters", "Laptop Stands", "Webcams", "Speakers"] },
];
export const categories = ["All products", ...categoryGroups.flatMap(({ label, subcategories }) => [label, ...subcategories.map((subcategory) => `${label}: ${subcategory}`)])];
export const products: Product[] = [
  { id: "studio-wireless", name: "Studio Wireless Headphones", category: "Accessories", subcategory: "Headsets", price: 89500, originalPrice: 110000, image: headphones.url, tag: "Bestseller", rating: "4.9", description: "Your world, on mute. Settle into rich, detailed sound with immersive noise cancellation and comfortable, all-day listening.", features: ["Active noise cancellation", "Up to 30 hours of listening", "Bluetooth wireless connection", "Soft, adjustable ear cushions"], colors: ["Midnight"] },
  { id: "air-buds", name: "Air Buds Pro", category: "Accessories", subcategory: "Earphones", price: 45900, originalPrice: 55000, image: earbuds.url, tag: "Popular", rating: "4.8", description: "Big sound. Small package. Everyday wireless earbuds with a pocket-friendly charging case, clear calls, and effortless listening.", features: ["Wireless charging case", "Clear voice calls", "Comfortable in-ear fit", "Compact, everyday carry"], colors: ["Cloud"] },
  { id: "minimal-watch", name: "Minimal Everyday Watch", category: "Accessories", subcategory: "Wearables", price: 32500, image: watch.url, tag: "New arrival", rating: "4.7", description: "A little less noise on your wrist. A clean analogue watch with a simple dial and comfortable strap, made for your everyday routine.", features: ["Minimal analogue dial", "Comfortable everyday strap", "Lightweight design", "Adjustable wrist fit"], colors: ["Stone"] },
  { id: "sound-go", name: "SoundGo Portable Speaker", category: "Accessories", subcategory: "Speakers", price: 38500, image: speaker.url, tag: "Staff pick", rating: "4.8", description: "Take the good vibes with you. A compact wireless speaker that brings full, room-filling sound to your desk, weekend, or next adventure.", features: ["Portable wireless audio", "Rechargeable battery", "Compact travel-ready shape", "Easy Bluetooth pairing"], colors: ["Midnight"] },
];
export const heroImage = headphones.url;
export function formatPrice(value: number) { return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value); }
export function getProduct(id: string) { return products.find((product) => product.id === id); }
export function filterProducts(category: string, search: string, sort: string) {
  const [selectedGroup, selectedSubcategory] = category.split(": ");
  const categoryMatches = (product: Product) => category === "All products"
    || product.category === category
    || (selectedSubcategory !== undefined && product.category === selectedGroup && product.subcategory === selectedSubcategory);
  const result = products.filter((product) => categoryMatches(product) && `${product.name} ${product.category} ${product.subcategory ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  if (sort === "price-low") return result.toSorted((a, b) => a.price - b.price);
  if (sort === "price-high") return result.toSorted((a, b) => b.price - a.price);
  return result;
}
