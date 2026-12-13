import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { filterProducts, products as sampleProducts, type Product } from "./catalog";
import { getDatabaseProduct, getDatabaseProductsByIds, getDatabaseProductsPage, getFeaturedProductIds } from "./database.server";

export type CatalogPage = { products: Product[]; total: number; page: number; pageSize: number };
const CATALOG_PAGE_SIZE = 12;

export const loadCatalogPage = createServerFn({ method: "GET" })
  .validator(z.object({ category: z.string().default("All products"), query: z.string().default(""), page: z.number().int().min(1).default(1) }))
  .handler(async ({ data }): Promise<CatalogPage> => {
  if (!process.env["DATABASE_URL"]) {
    const filtered = filterProducts(data.category, data.query, "featured", sampleProducts);
    const start = (data.page - 1) * CATALOG_PAGE_SIZE;
    return { products: filtered.slice(start, start + CATALOG_PAGE_SIZE), total: filtered.length, page: data.page, pageSize: CATALOG_PAGE_SIZE };
  }
  try {
    const result = await getDatabaseProductsPage({ ...data, pageSize: CATALOG_PAGE_SIZE });
    return { ...result, page: data.page, pageSize: CATALOG_PAGE_SIZE };
  } catch (error) {
    console.error("Catalog database unavailable; showing no products until it responds.", error);
    return { products: [], total: 0, page: data.page, pageSize: CATALOG_PAGE_SIZE };
  }
});

export const loadCatalogProductsByIds = createServerFn({ method: "GET" })
  .validator(z.object({ ids: z.array(z.string()).max(500) }))
  .handler(async ({ data }) => {
    if (!process.env["DATABASE_URL"]) return sampleProducts.filter((product) => data.ids.includes(product.id));
    try {
      return await getDatabaseProductsByIds(data.ids);
    } catch (error) {
      console.error("Requested products could not be loaded.", error);
      return [];
    }
  });

export const loadProduct = createServerFn({ method: "GET" })
  .validator(z.object({ productId: z.string() }))
  .handler(async ({ data }) => {
    if (!process.env["DATABASE_URL"]) return sampleProducts.find((product) => product.id === data.productId) ?? null;
    try {
      return await getDatabaseProduct(data.productId);
    } catch (error) {
      console.error("Product could not be loaded.", error);
      return null;
    }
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
