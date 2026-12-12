import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { getDatabaseProducts, getFeaturedProductIds, saveFeaturedProductIds } from "@/lib/database.server";
import { hasAdminSession, hasSameOrigin } from "@/lib/admin-auth.server";

const featuredSchema = z.object({ productIds: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80)).min(1).max(20) }).strict();

export const Route = createFileRoute("/api/admin/featured")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage featured products." }, { status: 401 });
        try {
          return Response.json({ productIds: await getFeaturedProductIds() }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Featured products could not be loaded.", error);
          return Response.json({ error: "Featured products could not be loaded." }, { status: 503 });
        }
      },
      PUT: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage featured products." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Featured product choices could not be read." }, { status: 400 });
        }
        const parsed = featuredSchema.safeParse(body);
        if (!parsed.success || new Set(parsed.data.productIds).size !== parsed.data.productIds.length) return Response.json({ error: "Choose between 1 and 20 unique featured products." }, { status: 400 });
        try {
          const availableIds = new Set((await getDatabaseProducts()).map((product) => product.id));
          if (parsed.data.productIds.some((id) => !availableIds.has(id))) return Response.json({ error: "One or more selected products are no longer available." }, { status: 400 });
          await saveFeaturedProductIds(parsed.data.productIds);
          return Response.json({ productIds: parsed.data.productIds }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Featured products could not be saved.", error);
          return Response.json({ error: "Featured products could not be saved." }, { status: 503 });
        }
      },
    },
  },
});
