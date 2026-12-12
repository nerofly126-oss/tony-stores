import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/lib/catalog";
import { ProductCard } from "./product-card";
import { Button } from "./ui/button";

const PRODUCTS_PER_PAGE = 12;

export function ProductGrid({ products }: { products: Product[] }) {
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(products.length / PRODUCTS_PER_PAGE);
  const start = (page - 1) * PRODUCTS_PER_PAGE;
  const pageProducts = products.slice(start, start + PRODUCTS_PER_PAGE);

  return <>
    <div className="product-grid">{pageProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    {pageCount > 1 && <nav className="product-pagination" aria-label="Product pages">
      <span>Showing {start + 1}–{Math.min(start + PRODUCTS_PER_PAGE, products.length)} of {products.length}</span>
      <div>
        <Button type="button" variant="outline" size="sm" aria-label="Previous page" disabled={page === 1} onClick={() => setPage((current) => current - 1)}><ChevronLeft size={16} />Previous</Button>
        <span className="product-pagination-page">{page} / {pageCount}</span>
        <Button type="button" variant="outline" size="sm" aria-label="Next page" disabled={page === pageCount} onClick={() => setPage((current) => current + 1)}>Next<ChevronRight size={16} /></Button>
      </div>
    </nav>}
  </>;
}
