import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ListFilter, Search, X } from "lucide-react";
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { CatalogPageSkeleton } from "@/components/page-skeletons";
import { PaginatedProductGrid } from "@/components/paginated-product-grid";
import { categoryGroups } from "@/lib/catalog";
import { loadCatalogPage, loadCatalogProductsByIds, loadFeaturedCatalogIds } from "@/lib/catalog.functions";
import type { Product } from "@/lib/catalog";

export const Route = createFileRoute("/")({
  pendingMs: 100,
  pendingComponent: CatalogPageSkeleton,
  validateSearch: z.object({ category: z.string().optional(), q: z.string().optional() }),
  loaderDeps: ({ search }) => ({ category: search.category ?? "All products", query: search.q ?? "" }),
  loader: async ({ deps }) => loadCatalogPage({ data: { ...deps, page: 1 } }),
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr);
    if (params.get("category") === "All products" || (params.has("q") && !params.get("q"))) {
      throw redirect({ to: "/", search: { category: undefined, q: undefined }, replace: true });
    }
  },
  head: () => ({ meta: [
    { title: "TONY STORES" },
    { name: "description", content: "Shop phones, PCs, headphones, wearables and everyday tech accessories at TONY STORES, priced in Nigerian naira." },
    { property: "og:title", content: "TONY STORES" },
    { property: "og:description", content: "Shop phones, PCs, headphones, wearables and everyday tech accessories at TONY STORES." },
    { property: "og:type", content: "website" }, { property: "og:url", content: "https://tonystores.vercel.app/" },
    { property: "og:site_name", content: "TONY STORES" }, { property: "og:image", content: "https://tonystores.vercel.app/tony-stores-share-square.png" },
    { property: "og:image:type", content: "image/png" }, { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "1200" },
    { property: "og:image:alt", content: "TONY STORES logo" }, { name: "twitter:card", content: "summary" },
    { name: "twitter:image", content: "https://tonystores.vercel.app/tony-stores-share-square.png" },
  ] }),
  component: Index,
});

function Index() {
  const catalogPage = Route.useLoaderData();
  const { category: selectedCategory, q: searchQuery } = Route.useSearch();
  const category = selectedCategory ?? "All products";
  const q = searchQuery ?? "";
  const navigate = Route.useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [featuredIdsReady, setFeaturedIdsReady] = useState(false);
  const carouselProducts = featuredProducts.length > 0 ? featuredProducts : catalogPage.products;
  const featuredLoaded = featuredIdsReady;
  const featuredProduct = featuredLoaded ? carouselProducts[featuredIndex % carouselProducts.length] : undefined;
  useEffect(() => {
    loadFeaturedCatalogIds().then((ids) => loadCatalogProductsByIds({ data: { ids } })).then(setFeaturedProducts).catch((error: unknown) => console.error("Featured products could not be loaded.", error)).finally(() => setFeaturedIdsReady(true));
  }, []);
  useEffect(() => {
    if (carouselProducts.length < 2) return;
    const interval = window.setInterval(() => setFeaturedIndex((index) => (index + 1) % carouselProducts.length), 6000);
    return () => window.clearInterval(interval);
  }, [carouselProducts.length]);
  useEffect(() => { setFeaturedIndex(0); }, [featuredProducts]);
  function changeCategory(next: string) { navigate({ search: { category: next === "All products" ? undefined : next, q: q || undefined }, hash: "catalog" }).catch(console.error); }
  return <>
    <section className="featured-wrap" aria-label="Featured products">
      <div className="featured-card" role="region" aria-roledescription="carousel" aria-label="Featured products">
        {featuredProduct ? <>
          <img key={featuredProduct.id} src={featuredProduct.image} alt={featuredProduct.name} className="featured-image" fetchPriority="high" />
          <div className="featured-copy" aria-live="polite"><span>{featuredProduct.originalPrice && featuredProduct.originalPrice > featuredProduct.price ? "On sale" : featuredProduct.tag || "Featured"}</span><h1>{featuredProduct.name}</h1><Link to="/products/$productId" params={{ productId: featuredProduct.id }} className="featured-link">View product</Link></div>
          <div className="featured-controls" aria-label="Featured product controls">
            <div className="featured-dots">{carouselProducts.map((product, index) => <button key={product.id} type="button" aria-label={`Show ${product.name}`} aria-pressed={index === featuredIndex} className={index === featuredIndex ? "is-active" : ""} onClick={() => setFeaturedIndex(index)} />)}</div>
            {carouselProducts.length > 1 && <div className="featured-arrows"><button type="button" aria-label="Previous featured product" onClick={() => setFeaturedIndex((featuredIndex - 1 + carouselProducts.length) % carouselProducts.length)}><ArrowLeft size={16} /></button><button type="button" aria-label="Next featured product" onClick={() => setFeaturedIndex((featuredIndex + 1) % carouselProducts.length)}><ArrowRight size={16} /></button></div>}
          </div>
        </> : !featuredLoaded ? <div className="featured-loading-skeleton" role="status"><LoaderCircle className="featured-loader" size={34} aria-hidden="true" /><span className="sr-only">Loading featured products</span></div> : <div className="featured-empty-state" aria-label="TONY STORES"><BrandLogo /></div>}
      </div>
    </section>
    <section className="catalog" id="catalog">
      <div className="catalog-heading"><div><h2>Explore products</h2></div><span className="catalog-count">{catalogPage.total} products</span></div>
      <div className="catalog-layout">
        <div className="catalog-main">
          <div className="catalog-toolbar">
            <Link to="/discover" search={{ q: q || undefined }} aria-label={q ? `Discover products: ${q}` : "Discover products"} className="catalog-search-wrap"><Search size={18} aria-hidden="true" /><span className="catalog-search-placeholder">{q || "Discover products"}</span></Link>
            <Button variant="outline" className="filter-toggle" aria-expanded={filtersOpen} aria-controls="category-filter-menu" onClick={() => setFiltersOpen(!filtersOpen)}>{filtersOpen ? <X size={17} /> : <ListFilter size={17} />}<span>Filter</span></Button>
          </div>
          {filtersOpen && <div className="category-filter-menu" id="category-filter-menu" aria-label="Filter by category">
            <Button variant="ghost" className={`sidebar-category ${category === "All products" ? "is-active" : ""}`} onClick={() => { changeCategory("All products"); setFiltersOpen(false); }} aria-pressed={category === "All products"}>All products</Button>
            {categoryGroups.map((group) => <section className="category-filter-group" key={group.label}>
              <Button variant="ghost" className={`sidebar-category ${category === group.label ? "is-active" : ""}`} onClick={() => { changeCategory(group.label); setFiltersOpen(false); }} aria-pressed={category === group.label}>{group.label}</Button>
              {group.subcategories.length > 0 && <div className="category-filter-children">{group.subcategories.map((subcategory) => {
                const selectedCategory = `${group.label}: ${subcategory}`;
                return <Button key={subcategory} variant="ghost" className={`sidebar-category filter-subcategory ${category === selectedCategory ? "is-active" : ""}`} onClick={() => { changeCategory(selectedCategory); setFiltersOpen(false); }} aria-pressed={category === selectedCategory}>{subcategory}</Button>;
              })}</div>}
            </section>)}
          </div>}
          {catalogPage.total > 0 ? <PaginatedProductGrid key={`${category}:${q}`} initialPage={catalogPage} category={category} query={q} /> : <div className="py-20 text-center"><h3 className="text-lg font-semibold">No products found</h3><p className="mt-2 text-sm text-muted-foreground">Try another search or explore the full collection.</p><Button variant="outline" className="mt-5" onClick={() => navigate({ search: { category: undefined, q: undefined }, resetScroll: false }).catch(console.error)}>View all products</Button></div>}
        </div>
      </div>
    </section>
  </>;
}
