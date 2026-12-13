import productData from "@/data/products.json";

export type ProductImage = { url: string; publicId?: string };
export type Product = { id: string; name: string; category: string; subcategory?: string; price: number; originalPrice?: number; image: string; imagePublicId?: string; images?: ProductImage[]; tag: string; rating: string; description: string; features: string[]; colors: string[] };
export const categoryGroups = [
  { label: "Phones", subcategories: ["Xiaomi", "Samsung", "iPhone", "Huawei", "Google Pixel", "OnePlus", "OPPO", "vivo", "TECNO", "Infinix", "HONOR", "Motorola", "Nokia", "realme"] },
  { label: "PCs & Laptops", subcategories: ["HP", "Dell", "Lenovo", "MacBook", "ASUS", "Acer", "MSI", "Microsoft Surface", "Samsung", "Huawei"] },
  { label: "Accessories", subcategories: ["Headsets", "Earphones", "Gamepads", "Wearables", "Chargers & Cables", "Power Banks", "Cases & Covers", "Screen Protectors", "Keyboards", "Mice", "Storage", "Hubs & Adapters", "Laptop Stands", "Webcams", "Speakers"] },
];
export const categories = ["All products", ...categoryGroups.flatMap(({ label, subcategories }) => [label, ...subcategories.map((subcategory) => `${label}: ${subcategory}`)])];
export let products: Product[] = productData.map((product) => ({ ...product }));
export function replaceProducts(next: Product[]) { products = next; }
export function formatPrice(value: number) { return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value); }
export function getProduct(id: string) { return products.find((product) => product.id === id); }
export function filterProducts(category: string, search: string, sort: string, source: Product[] = products) {
  const [selectedGroup, selectedSubcategory] = category.split(": ");
  const categoryMatches = (product: Product) => category === "All products"
    || product.category === category
    || (selectedSubcategory !== undefined && product.category === selectedGroup && product.subcategory === selectedSubcategory);
  const result = source.filter((product) => categoryMatches(product) && `${product.name} ${product.category} ${product.subcategory ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  if (sort === "price-low") return result.toSorted((a, b) => a.price - b.price);
  if (sort === "price-high") return result.toSorted((a, b) => b.price - a.price);
  return result;
}
