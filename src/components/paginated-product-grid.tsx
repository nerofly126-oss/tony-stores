import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCardsSkeleton } from "@/components/page-skeletons";
import { loadCatalogPage, type CatalogPage } from "@/lib/catalog.functions";
import { useUpdateProductCatalog } from "@/lib/product-catalog";
import { ProductGrid } from "@/components/product-grid";

export function PaginatedProductGrid({ initialPage, category, query }: { initialPage: CatalogPage; category: string; query: string }) {
  const [catalogPage, setCatalogPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const updateCatalog = useUpdateProductCatalog();
  const pageCount = Math.ceil(catalogPage.total / catalogPage.pageSize);

  useEffect(() => {
    updateCatalog((current) => [...new Map([...current, ...catalogPage.products].map((product) => [product.id, product])).values()]);
  }, [catalogPage.products, updateCatalog]);

  async function changePage(page: number) {
    if (page < 1 || page > pageCount || loading) return;
    setLoading(true);
    try {
      const nextPage = await loadCatalogPage({ data: { category, query, page } });
      setCatalogPage(nextPage);
      const catalogTop = document.querySelector(".catalog")?.getBoundingClientRect().top ?? 0;
      window.scrollTo({ top: window.scrollY + catalogTop - 20, behavior: "smooth" });
    } catch (error) {
      console.error("The next product page could not be loaded.", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="paginated-products-loading"><LoaderCircle className="paginated-products-spinner" size={24} aria-hidden="true" /><span className="sr-only">Loading products</span><ProductCardsSkeleton count={6} /></div>;

  return <>
    <ProductGrid key={catalogPage.page} products={catalogPage.products} />
    {pageCount > 1 && <nav className="product-pagination" aria-label="Product pages">
      <span>Showing {(catalogPage.page - 1) * catalogPage.pageSize + 1}–{Math.min(catalogPage.page * catalogPage.pageSize, catalogPage.total)} of {catalogPage.total}</span>
      <div>
        <Button type="button" variant="outline" size="sm" aria-label="Previous page" disabled={catalogPage.page <= 1} onClick={() => changePage(catalogPage.page - 1)}><ChevronLeft size={16} />Previous</Button>
        <span className="product-pagination-page">{catalogPage.page} / {pageCount}</span>
        <Button type="button" variant="outline" size="sm" aria-label="Next page" disabled={catalogPage.page >= pageCount} onClick={() => changePage(catalogPage.page + 1)}>Next<ChevronRight size={16} /></Button>
      </div>
    </nav>}
  </>;
}
