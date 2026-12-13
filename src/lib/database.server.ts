import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import type { Product } from "./catalog";
import { bankTransferDetails, type BankAccountDetails } from "./checkout";

const databaseProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  subcategory: z.string().nullable(),
  price: z.number(),
  original_price: z.number().nullable(),
  image: z.string(),
  image_public_id: z.string().nullable(),
  images: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).default([]),
  tag: z.string(),
  rating: z.string(),
  description: z.string(),
  features: z.array(z.string()),
  colors: z.array(z.string()),
});

export type ProductReview = {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  status: "pending" | "approved";
  createdAt: string;
};
const databaseReviewSchema = z.object({
  id: z.string(),
  product_id: z.string(),
  product_name: z.string().optional(),
  customer_name: z.string(),
  rating: z.number(),
  comment: z.string(),
  status: z.enum(["pending", "approved"]),
  created_at: z.union([z.date(), z.string()]),
});

function database() {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");
  return neon(connectionString);
}

async function ensureTable() {
  const sql = database();
  await sql`CREATE TABLE IF NOT EXISTS tony_products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    subcategory TEXT,
    price INTEGER NOT NULL CHECK (price >= 0),
    original_price INTEGER CHECK (original_price IS NULL OR original_price >= 0),
    image TEXT NOT NULL,
    image_public_id TEXT,
    tag TEXT NOT NULL DEFAULT '',
    rating TEXT NOT NULL DEFAULT '5.0',
    description TEXT NOT NULL DEFAULT '',
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    colors JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS tony_store_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS tony_product_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id TEXT NOT NULL REFERENCES tony_products(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS tony_product_reviews_public_idx ON tony_product_reviews (product_id, status, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS tony_featured_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    product_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`ALTER TABLE tony_products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb`;
}

function mapReview(value: unknown): ProductReview {
  const row = databaseReviewSchema.parse(value);
  const createdAt = row.created_at;
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name ?? "Product",
    customerName: row.customer_name,
    rating: row.rating,
    comment: row.comment,
    status: row.status,
    createdAt: createdAt instanceof Date ? createdAt.toISOString() : new Date(createdAt).toISOString(),
  };
}

export async function getApprovedProductReviews(productId: string) {
  await ensureTable();
  const rows = await database()`
    SELECT r.id, r.product_id, p.name AS product_name, r.customer_name, r.rating, r.comment, r.status, r.created_at
    FROM tony_product_reviews r
    JOIN tony_products p ON p.id = r.product_id
    WHERE r.product_id = ${productId} AND r.status = 'approved'
    ORDER BY r.created_at DESC
  `;
  return rows.map(mapReview);
}

export async function submitProductReview(review: { productId: string; customerName: string; rating: number; comment: string }) {
  await ensureTable();
  const rows = await database()`
    INSERT INTO tony_product_reviews (product_id, customer_name, rating, comment)
    VALUES (${review.productId}, ${review.customerName}, ${review.rating}, ${review.comment})
    RETURNING id, product_id, customer_name, rating, comment, status, created_at
  `;
  const row = rows[0];
  if (!row) throw new Error("Review could not be saved.");
  return mapReview({ ...row, product_name: "Product" });
}

export async function getProductReviewsForAdmin() {
  await ensureTable();
  const rows = await database()`
    SELECT r.id, r.product_id, p.name AS product_name, r.customer_name, r.rating, r.comment, r.status, r.created_at
    FROM tony_product_reviews r
    JOIN tony_products p ON p.id = r.product_id
    ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC
  `;
  return rows.map(mapReview);
}

export async function setProductReviewStatus(id: string, status: "approved" | "pending") {
  await ensureTable();
  const rows = await database()`
    UPDATE tony_product_reviews SET status = ${status}
    WHERE id = ${id}::uuid
    RETURNING id
  `;
  return rows.length > 0;
}

export async function deleteProductReview(id: string) {
  await ensureTable();
  const rows = await database()`
    DELETE FROM tony_product_reviews WHERE id = ${id}::uuid RETURNING id
  `;
  return rows.length > 0;
}

export async function getFeaturedProductIds() {
  await ensureTable();
  const rows = await database()`
    SELECT product_ids FROM tony_featured_settings WHERE id = 1 LIMIT 1
  `;
  const value: unknown = rows[0]?.["product_ids"];
  const parsed = z.array(z.string()).safeParse(value);
  return parsed.success ? parsed.data : [];
}

export async function saveFeaturedProductIds(productIds: string[]) {
  await ensureTable();
  await database()`
    INSERT INTO tony_featured_settings (id, product_ids)
    VALUES (1, ${JSON.stringify(productIds)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET product_ids = EXCLUDED.product_ids, updated_at = NOW()
  `;
}

export async function getStoreBankDetails(): Promise<BankAccountDetails> {
  await ensureTable();
  const rows = await database()`
    SELECT bank_name, account_name, account_number
    FROM tony_store_settings
    WHERE id = 1
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return bankTransferDetails;
  return {
    bankName: String(row["bank_name"]),
    accountName: String(row["account_name"]),
    accountNumber: String(row["account_number"]),
  };
}

export async function saveStoreBankDetails(details: BankAccountDetails) {
  await ensureTable();
  await database()`
    INSERT INTO tony_store_settings (id, bank_name, account_name, account_number)
    VALUES (1, ${details.bankName}, ${details.accountName}, ${details.accountNumber})
    ON CONFLICT (id) DO UPDATE SET
      bank_name = EXCLUDED.bank_name,
      account_name = EXCLUDED.account_name,
      account_number = EXCLUDED.account_number,
      updated_at = NOW()
  `;
}

function mapRow(value: unknown): Product {
  const row = databaseProductSchema.parse(value);
  const images = row.images.length > 0 ? row.images : [{ url: row.image, ...(row.image_public_id ? { publicId: row.image_public_id } : {}) }];
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    ...(row.subcategory ? { subcategory: row.subcategory } : {}),
    price: row.price,
    ...(row.original_price !== null ? { originalPrice: row.original_price } : {}),
    image: row.image,
    ...(row.image_public_id ? { imagePublicId: row.image_public_id } : {}),
    images,
    tag: row.tag,
    rating: row.rating,
    description: row.description,
    features: row.features,
    colors: row.colors,
  };
}

export async function getDatabaseProducts() {
  await ensureTable();
  const rows = await database()`
    SELECT id, name, category, subcategory, price, original_price, image, image_public_id, images, tag, rating, description, features, colors
    FROM tony_products
    ORDER BY created_at DESC
  `;
  return rows.map(mapRow);
}

export async function getDatabaseProductsPage({ category, query, page, pageSize }: { category: string; query: string; page: number; pageSize: number }) {
  await ensureTable();
  const sql = database();
  const [group, subcategory] = category.split(": ");
  const normalizedGroup = category === "All products" ? "" : group ?? "";
  const normalizedSubcategory = category.includes(": ") ? subcategory ?? "" : null;
  const searchPattern = `%${query}%`;
  const offset = (page - 1) * pageSize;
  const [rows, countRows] = await Promise.all([
    sql`SELECT id, name, category, subcategory, price, original_price, image, image_public_id, images, tag, rating, description, features, colors
      FROM tony_products
      WHERE (${category === "All products"} OR (category = ${normalizedGroup} AND (${normalizedSubcategory === null} OR subcategory = ${normalizedSubcategory})))
        AND (${query === ""} OR name ILIKE ${searchPattern} OR category ILIKE ${searchPattern} OR COALESCE(subcategory, '') ILIKE ${searchPattern})
      ORDER BY created_at DESC LIMIT ${pageSize} OFFSET ${offset}`,
    sql`SELECT COUNT(*)::int AS total FROM tony_products
      WHERE (${category === "All products"} OR (category = ${normalizedGroup} AND (${normalizedSubcategory === null} OR subcategory = ${normalizedSubcategory})))
        AND (${query === ""} OR name ILIKE ${searchPattern} OR category ILIKE ${searchPattern} OR COALESCE(subcategory, '') ILIKE ${searchPattern})`,
  ]);
  return { products: rows.map(mapRow), total: Number(countRows[0]?.["total"] ?? 0) };
}

export async function getDatabaseProductsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  await ensureTable();
  const rows = await database()`
    SELECT id, name, category, subcategory, price, original_price, image, image_public_id, images, tag, rating, description, features, colors
    FROM tony_products WHERE id = ANY(${ids.slice(0, 500)}::text[])
  `;
  const productsById = new Map<string, Product>();
  for (const row of rows) {
    const product = mapRow(row);
    productsById.set(product.id, product);
  }
  return ids.flatMap((id) => {
    const product = productsById.get(id);
    return product ? [product] : [];
  });
}

export async function getDatabaseProduct(id: string) {
  const result = await getDatabaseProductsByIds([id]);
  return result[0] ?? null;
}

export async function saveDatabaseProduct(product: Product) {
  await ensureTable();
  const sql = database();
  await sql`
    INSERT INTO tony_products (id, name, category, subcategory, price, original_price, image, image_public_id, images, tag, rating, description, features, colors)
    VALUES (${product.id}, ${product.name}, ${product.category}, ${product.subcategory ?? null}, ${product.price}, ${product.originalPrice ?? null}, ${product.image}, ${product.imagePublicId ?? null}, ${JSON.stringify(product.images ?? [{ url: product.image, ...(product.imagePublicId ? { publicId: product.imagePublicId } : {}) }])}::jsonb, ${product.tag}, ${product.rating}, ${product.description}, ${JSON.stringify(product.features)}::jsonb, ${JSON.stringify(product.colors)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      category = EXCLUDED.category,
      subcategory = EXCLUDED.subcategory,
      price = EXCLUDED.price,
      original_price = EXCLUDED.original_price,
      image = EXCLUDED.image,
      image_public_id = EXCLUDED.image_public_id,
      images = EXCLUDED.images,
      tag = EXCLUDED.tag,
      rating = EXCLUDED.rating,
      description = EXCLUDED.description,
      features = EXCLUDED.features,
      colors = EXCLUDED.colors,
      updated_at = NOW()
  `;
}

export async function deleteDatabaseProduct(id: string) {
  await ensureTable();
  const rows = await database()`
    DELETE FROM tony_products WHERE id = ${id}
    RETURNING image_public_id, images
  `;
  await database()`
    UPDATE tony_featured_settings
    SET product_ids = COALESCE((
      SELECT jsonb_agg(featured_id)
      FROM jsonb_array_elements_text(product_ids) AS featured_ids(featured_id)
      WHERE featured_id <> ${id}
    ), '[]'::jsonb), updated_at = NOW()
    WHERE id = 1
  `;
  const row = rows[0];
  const imageIds = new Set<string>();
  if (typeof row?.["image_public_id"] === "string") imageIds.add(row["image_public_id"]);
  if (Array.isArray(row?.["images"])) {
    for (const image of row["images"]) {
      if (typeof image === "object" && image !== null && "publicId" in image && typeof image.publicId === "string") imageIds.add(image.publicId);
    }
  }
  return [...imageIds];
}
