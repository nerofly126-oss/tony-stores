import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const databaseUrl = process.env["DATABASE_URL"];
if (!databaseUrl) throw new Error("DATABASE_URL is missing.");
const sql = neon(databaseUrl);
const products = JSON.parse(await readFile("src/data/products.json", "utf8"));

for (const product of products) {
  if (!product.imagePublicId || !product.image.startsWith("https://res.cloudinary.com/")) {
    throw new Error(`Cloudinary image details for ${product.id} are missing from src/data/products.json.`);
  }
  const images = JSON.stringify(product.images);
  const rows = await sql`UPDATE tony_products SET image = ${product.image}, image_public_id = ${product.imagePublicId}, images = ${images}::jsonb, updated_at = NOW() WHERE id = ${product.id} RETURNING id`;
  if (rows.length !== 1) throw new Error(`Database product ${product.id} was not found.`);
}

process.stdout.write(`Updated ${products.length} database products.\n`);
