import { Skeleton } from "@/components/ui/skeleton";

export function CatalogPageSkeleton() {
  return <div className="catalog-skeleton" aria-label="Loading products" role="status">
    <Skeleton className="loading-skeleton catalog-skeleton-hero" />
    <section className="catalog catalog-skeleton-content">
      <div className="catalog-heading"><Skeleton className="loading-skeleton h-8 w-48" /><Skeleton className="loading-skeleton h-4 w-20" /></div>
      <div className="catalog-toolbar"><Skeleton className="loading-skeleton h-11 flex-1 rounded-full" /><Skeleton className="loading-skeleton h-11 w-24 rounded-full" /></div>
      <div className="product-grid">{Array.from({ length: 6 }, (_, index) => <div className="catalog-skeleton-card" key={index}><Skeleton className="loading-skeleton aspect-square w-full rounded-xl" /><Skeleton className="loading-skeleton mt-3 h-4 w-4/5" /><Skeleton className="loading-skeleton mt-2 h-4 w-2/5" /></div>)}</div>
    </section>
  </div>;
}

export function ProductCardsSkeleton({ count = 6 }: { count?: number }) {
  return <div className="product-grid" role="status" aria-label="Loading products">{Array.from({ length: count }, (_, index) => <div className="catalog-skeleton-card" key={index}><Skeleton className="loading-skeleton aspect-square w-full rounded-xl" /><Skeleton className="loading-skeleton mt-3 h-4 w-4/5" /><Skeleton className="loading-skeleton mt-2 h-4 w-2/5" /></div>)}</div>;
}

export function ProductPageSkeleton() {
  return <div className="content-wrap product-detail-page product-skeleton" role="status" aria-label="Loading product">
    <Skeleton className="loading-skeleton mb-5 h-8 w-8 rounded-full" />
    <div className="detail-grid"><Skeleton className="loading-skeleton aspect-square w-full rounded-2xl" /><div className="product-skeleton-copy"><Skeleton className="loading-skeleton h-4 w-20" /><Skeleton className="loading-skeleton mt-4 h-10 w-4/5" /><Skeleton className="loading-skeleton mt-5 h-7 w-36" /><Skeleton className="loading-skeleton mt-7 h-20 w-full" /><Skeleton className="loading-skeleton mt-7 h-11 w-full" /><Skeleton className="loading-skeleton mt-3 h-11 w-full" /><Skeleton className="loading-skeleton mt-8 h-28 w-full" /></div></div>
  </div>;
}

export function CartPageSkeleton() {
  return <div className="content-wrap checkout-page cart-skeleton" role="status" aria-label="Loading cart">
    <Skeleton className="loading-skeleton mb-5 h-8 w-8 rounded-full" /><Skeleton className="loading-skeleton h-10 w-52" />
    <div className="cart-layout"><div className="cart-skeleton-rows">{Array.from({ length: 3 }, (_, index) => <div className="cart-skeleton-row" key={index}><Skeleton className="loading-skeleton h-[68px] w-[68px] rounded-lg" /><div><Skeleton className="loading-skeleton h-4 w-44" /><Skeleton className="loading-skeleton mt-3 h-3 w-28" /></div><Skeleton className="loading-skeleton h-8 w-24 rounded-md" /></div>)}</div><div className="cart-skeleton-summary"><Skeleton className="loading-skeleton h-5 w-36" /><Skeleton className="loading-skeleton mt-7 h-4 w-full" /><Skeleton className="loading-skeleton mt-4 h-4 w-full" /><Skeleton className="loading-skeleton mt-8 h-11 w-full" /></div></div>
  </div>;
}
