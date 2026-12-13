import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { hasAdminSession, hasSameOrigin } from "@/lib/admin-auth.server";
import { deleteProductImage } from "@/lib/cloudinary.server";
import { deleteDatabaseProduct, getDatabaseProducts, saveDatabaseProduct } from "@/lib/database.server";

const productSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80),
  subcategory: z.string().trim().max(80).optional(),
  price: z.number().int().nonnegative().max(1000000000),
  originalPrice: z.number().int().nonnegative().max(1000000000).optional(),
  image: z.string().max(2000).refine((value) => {
    try { return new URL(value).protocol === "https:" && new URL(value).hostname === "res.cloudinary.com"; } catch { return false; }
  }),
  imagePublicId: z.string().max(255).optional(),
  images: z.array(z.object({
    url: z.string().max(2000).refine((value) => {
      try { return new URL(value).protocol === "https:" && new URL(value).hostname === "res.cloudinary.com"; } catch { return false; }
    }),
    publicId: z.string().max(255).optional(),
  }).strict()).max(8).optional(),
  tag: z.string().trim().max(40),
  rating: z.string().regex(/^([0-5](\.\d)?)$/),
  description: z.string().trim().max(3000),
  features: z.array(z.string().trim().min(1)),
  colors: z.array(z.string().trim().min(1).max(50)).max(12),
}).strict().transform((product) => ({
  id: product.id,
  name: product.name,
  category: product.category,
  ...(product.subcategory ? { subcategory: product.subcategory } : {}),
  price: product.price,
  ...(product.originalPrice !== undefined ? { originalPrice: product.originalPrice } : {}),
  image: product.image,
  ...(product.imagePublicId ? { imagePublicId: product.imagePublicId } : {}),
  images: product.images?.length ? product.images : [{ url: product.image, ...(product.imagePublicId ? { publicId: product.imagePublicId } : {}) }],
  tag: product.tag,
  rating: product.rating,
  description: product.description,
  features: product.features,
  colors: product.colors,
}));
const deleteSchema = z.object({ id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80) }).strict();

function productValidationMessage(issues: z.ZodIssue[]) {
  const messages: Record<string, string> = {
    id: "Use a product ID with lowercase letters, numbers, and hyphens only.",
    name: "Enter a product name no longer than 160 characters.",
    category: "Choose a valid product category.",
    subcategory: "Choose a valid subcategory.",
    price: "Enter a whole-number price of zero or more.",
    originalPrice: "Enter a whole-number previous price of zero or more, or leave it blank.",
    image: "Add a product photo before saving.",
    images: "One or more product photos could not be read. Remove them and upload them again.",
    tag: "Keep the product tag to 40 characters or fewer.",
    rating: "Enter a rating from 0 to 5, such as 4.8.",
    description: "Keep the product description to 3,000 characters or fewer.",
    features: "Remove any blank feature lines.",
    colors: "Use up to 12 colour names, separated by commas.",
  };
  const fields = [...new Set(issues.map((issue) => String(issue.path[0] ?? "")))];
  const details = fields.map((field) => messages[field] ?? "Refresh the form and check the product details.");
  return `Please check the product details. ${details.join(" ")}`;
}

export const Route = createFileRoute("/api/admin/products")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage products." }, { status: 401 });
        try {
          return Response.json({ products: await getDatabaseProducts() }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin product list failed.", error);
          return Response.json({ error: "The database is not available. Check DATABASE_URL." }, { status: 503 });
        }
      },
      PUT: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage products." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Product details could not be read." }, { status: 400 });
        }
        const parsed = productSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ error: productValidationMessage(parsed.error.issues) }, { status: 400 });
        }
        try {
          const existing = (await getDatabaseProducts()).find((item) => item.id === parsed.data.id);
          await saveDatabaseProduct(parsed.data);
          if (existing) {
            const retainedIds = new Set(parsed.data.images.flatMap((image) => image.publicId ? [image.publicId] : []));
            const previousIds = new Set([...(existing.images ?? []).flatMap((image) => image.publicId ? [image.publicId] : []), ...(existing.imagePublicId ? [existing.imagePublicId] : [])]);
            await Promise.all([...previousIds].filter((id) => !retainedIds.has(id)).map((id) => deleteProductImage(id).catch((error: unknown) => console.error("Old Cloudinary image cleanup failed.", error))));
          }
          return Response.json({ product: parsed.data }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin product save failed.", error);
          return Response.json({ error: "The product could not be saved. Check the database connection and retry." }, { status: 503 });
        }
      },
      DELETE: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage products." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Product could not be identified." }, { status: 400 });
        }
        const parsed = deleteSchema.safeParse(body);
        if (!parsed.success) return Response.json({ error: "Product could not be identified." }, { status: 400 });
        try {
          const publicIds = await deleteDatabaseProduct(parsed.data.id);
          await Promise.all(publicIds.map((publicId) => deleteProductImage(publicId).catch((error: unknown) => console.error("Deleted product image cleanup failed.", error))));
          return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin product removal failed.", error);
          return Response.json({ error: "The product could not be removed. Retry in a moment." }, { status: 503 });
        }
      },
    },
  },
});
