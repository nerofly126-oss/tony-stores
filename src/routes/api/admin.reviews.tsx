import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { deleteProductReview, getProductReviewsForAdmin, setProductReviewStatus } from "@/lib/database.server";
import { hasAdminSession, hasSameOrigin } from "@/lib/admin-auth.server";

const reviewIdSchema = z.object({ id: z.string().uuid() }).strict();
const statusSchema = reviewIdSchema.extend({ status: z.enum(["pending", "approved"]) });

export const Route = createFileRoute("/api/admin/reviews")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage reviews." }, { status: 401 });
        try {
          return Response.json({ reviews: await getProductReviewsForAdmin() }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin review list failed.", error);
          return Response.json({ error: "Reviews could not be loaded." }, { status: 503 });
        }
      },
      PATCH: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage reviews." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Review details could not be read." }, { status: 400 });
        }
        const parsed = statusSchema.safeParse(body);
        if (!parsed.success) return Response.json({ error: "Review status is invalid." }, { status: 400 });
        try {
          const updated = await setProductReviewStatus(parsed.data.id, parsed.data.status);
          if (!updated) return Response.json({ error: "Review was not found." }, { status: 404 });
          return Response.json({ updated: true }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin review moderation failed.", error);
          return Response.json({ error: "Review status could not be updated." }, { status: 503 });
        }
      },
      DELETE: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage reviews." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Review details could not be read." }, { status: 400 });
        }
        const parsed = reviewIdSchema.safeParse(body);
        if (!parsed.success) return Response.json({ error: "Review could not be identified." }, { status: 400 });
        try {
          const deleted = await deleteProductReview(parsed.data.id);
          if (!deleted) return Response.json({ error: "Review was not found." }, { status: 404 });
          return Response.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin review removal failed.", error);
          return Response.json({ error: "Review could not be removed." }, { status: 503 });
        }
      },
    },
  },
});
