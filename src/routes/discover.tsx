import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { CatalogPageSkeleton } from "@/components/page-skeletons";
import { ProductGrid } from "@/components/product-grid";
import { filterProducts } from "@/lib/catalog";
import { useProductCatalog } from "@/lib/product-catalog";

const SEARCH_HISTORY_KEY = "tony-stores-search-history";
const SEARCH_HISTORY_LIMIT = 8;

function readSearchHistory() {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(SEARCH_HISTORY_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((term): term is string => typeof term === "string").slice(0, SEARCH_HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/discover")({
  pendingMs: 100,
  pendingComponent: CatalogPageSkeleton,
  validateSearch: z.object({ q: z.string().catch("").default("") }),
  head: () => ({
    meta: [
      { title: "TONY STORES" },
      { name: "description", content: "Discover phones, PCs, gadgets and everyday tech accessories at TONY STORES." },
      { property: "og:title", content: "TONY STORES" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tonystores.vercel.app/discover" },
      { property: "og:image", content: "https://tonystores.vercel.app/tony-stores-share-square.png" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const catalog = useProductCatalog();
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const query = q.trim();
  const filtered = query ? filterProducts("All products", query, "featured") : catalog;

  useEffect(() => {
    inputRef.current?.focus();
    setSearchHistory(readSearchHistory());
  }, []);

  function rememberSearch(value: string) {
    const term = value.trim();
    if (!term) return;
    const next = [term, ...searchHistory.filter((item) => item.toLocaleLowerCase() !== term.toLocaleLowerCase())].slice(0, SEARCH_HISTORY_LIMIT);
    setSearchHistory(next);
    try {
      window.localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Search history remains available for this page visit when local storage is unavailable.
    }
  }

  function clearSearchHistory() {
    setSearchHistory([]);
    try {
      window.localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch {
      // Keep the visible history cleared even when local storage is unavailable.
    }
  }

  const showHistory = !query && searchHistory.length > 0;
  return <main className="content-wrap store-search-page">
    <div className="search-page-topline">
      <Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: undefined, q: undefined }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link>
      <h1>Discover</h1>
    </div>
    <div className="store-search-input-wrap">
      <input ref={inputRef} type="search" aria-label="Discover products" placeholder="Discover products" value={q} onKeyDown={(event) => { if (event.key === "Enter") rememberSearch(q); }} onChange={(event) => { navigate({ search: { q: event.target.value || undefined }, replace: true, resetScroll: false }).catch(console.error); }} />
      {q && <Button type="button" variant="ghost" size="icon" aria-label="Clear search" onClick={() => { navigate({ search: { q: undefined }, replace: true, resetScroll: false }).catch(console.error); inputRef.current?.focus(); }}><X size={17} /></Button>}
      <Search size={21} aria-hidden="true" />
    </div>
    {showHistory && <div className="search-history" aria-label="Recent searches">
      <div className="search-history-heading"><h2>Recent searches</h2><button type="button" onClick={clearSearchHistory}>Clear history</button></div>
      {searchHistory.map((term) => <button key={term} type="button" className="search-suggestion search-history-item" onClick={() => { navigate({ search: { q: term }, replace: false, resetScroll: false }).catch(console.error); inputRef.current?.focus(); }}><span>{term}</span></button>)}
    </div>}
    {query && filtered.length > 0 && <div className="search-suggestions" role="listbox" aria-label="Matching products">
      {filtered.slice(0, 5).map((product) => <Link key={product.id} to="/products/$productId" params={{ productId: product.id }} className="search-suggestion" role="option" aria-selected="false" onClick={() => rememberSearch(query)}><span>{product.name}</span></Link>)}
    </div>}
    <section className="search-product-results" aria-labelledby="search-product-results-title">
      <div className="search-page-results-heading"><h2 id="search-product-results-title">{query ? `Products for “${query}”` : "Products to discover"}</h2><span>{filtered.length} {filtered.length === 1 ? "product" : "products"}</span></div>
      {filtered.length > 0 ? <ProductGrid key={query || "all-products"} products={filtered} /> : <div className="search-page-empty"><h2>No products match “{query}”</h2><p>Try a different product name, brand, or category.</p></div>}
    </section>
  </main>;
}
