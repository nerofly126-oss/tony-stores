import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { replaceProducts, type Product } from "./catalog";

type ProductCatalogContextValue = {
  products: Product[];
  update: (next: Product[] | ((current: Product[]) => Product[])) => void;
};

const ProductCatalogContext = createContext<ProductCatalogContextValue>({ products: [], update: () => undefined });

export function ProductCatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Product[]>([]);

  const update = useCallback((next: Product[] | ((current: Product[]) => Product[])) => {
    setCatalog(next);
  }, []);

  useEffect(() => { replaceProducts(catalog); }, [catalog]);

  return <ProductCatalogContext.Provider value={{ products: catalog, update }}>{children}</ProductCatalogContext.Provider>;
}

export function useProductCatalog() {
  return useContext(ProductCatalogContext).products;
}

export function useUpdateProductCatalog() {
  return useContext(ProductCatalogContext).update;
}
