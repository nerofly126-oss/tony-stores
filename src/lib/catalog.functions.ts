import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { products as sampleProducts, type Product } from "./catalog";
import { getDatabaseProducts, getFeaturedProductIds } from "./database.server";

export const loadCatalog = createServerFn({ method: "GET" }).handler(async (): Promise<Product[]> => {
  if (typeof window !== "undefined" || !process.env["DATABASE_URL"]) return sampleProducts;
  try {
    return await getDatabaseProducts();
  } catch (error) {
    console.error("Catalog database unavailable; using sample products.", error);
    return sampleProducts;
  }
});

export const loadProduct = createServerFn({ method: "GET" })
  .validator(z.object({ productId: z.string() }))
  .handler(async ({ data }) => {
    const allProducts = await loadCatalog();
    return allProducts.find((product) => product.id === data.productId) ?? null;
  });

export const loadFeaturedCatalogIds = createServerFn({ method: "GET" }).handler(async (): Promise<string[]> => {
  if (typeof window !== "undefined" || !process.env["DATABASE_URL"]) return [];
  try {
    return await getFeaturedProductIds();
  } catch (error) {
    console.error("Featured product settings could not be loaded.", error);
    return [];
  }
});
