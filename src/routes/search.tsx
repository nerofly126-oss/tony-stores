import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Search, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { ProductGrid } from "@/components/product-grid";
import { CatalogPageSkeleton } from "@/components/page-skeletons";
import { filterProducts } from "@/lib/catalog";
import { useProductCatalog } from "@/lib/product-catalog";

export const Route = createFileRoute("/search")({
  pendingMs: 100,
  pendingComponent: CatalogPageSkeleton,
  validateSearch: z.object({ q: z.string().catch("").default("") }),
  head: () => ({
    meta: [
      { title: "Search Products | TONY STORES" },
      { name: "description", content: "Search the TONY STORES collection of gadgets and accessories." },
      { property: "og:title", content: "Search Products | TONY STORES" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tonystores.vercel.app/search" },
      { property: "og:image", content: "https://tonystores.vercel.app/favicon.png" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  useProductCatalog();
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const filtered = filterProducts("All products", q, "featured");

  useEffect(() => { inputRef.current?.focus(); }, []);

  return <main className="content-wrap store-search-page">
    <div className="search-page-topline">
      <Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link>
      <h1>Search</h1>
    </div>
    <div className="store-search-input-wrap"><Search size={20} aria-hidden="true" /><input ref={inputRef} type="search" aria-label="Search products" placeholder="Search products" value={q} onChange={(event) => { navigate({ search: { q: event.target.value }, replace: true, resetScroll: false }).catch(console.error); }} /><Button type="button" variant="ghost" size="icon" aria-label="Clear search" onClick={() => { navigate({ search: { q: "" }, replace: true, resetScroll: false }).catch(console.error); inputRef.current?.focus(); }}><X size={17} /></Button></div>
    <div className="search-page-results-heading"><h2>{q ? `Results for “${q}”` : "All products"}</h2><span>{filtered.length} {filtered.length === 1 ? "product" : "products"}</span></div>
    {filtered.length > 0 ? <ProductGrid key={q} products={filtered} /> : <div className="search-page-empty"><h2>No products found</h2><p>Try another product name or search term.</p></div>}
  </main>;
}
