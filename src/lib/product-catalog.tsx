import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadCatalog } from "./catalog.functions";
import { products as sampleProducts, replaceProducts, type Product } from "./catalog";

const ProductCatalogContext = createContext<{ products: Product[]; ready: boolean }>({ products: sampleProducts, ready: false });

export function ProductCatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(sampleProducts);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadCatalog().then((remoteProducts) => {
      replaceProducts(remoteProducts);
      setCatalog(remoteProducts);
    }).catch((error: unknown) => console.error("Product catalog could not be refreshed.", error)).finally(() => setReady(true));
  }, []);

  return <ProductCatalogContext.Provider value={{ products: catalog, ready }}>{children}</ProductCatalogContext.Provider>;
}

export function useProductCatalog() {
  return useContext(ProductCatalogContext).products;
}

export function useProductCatalogReady() {
  return useContext(ProductCatalogContext).ready;
}
