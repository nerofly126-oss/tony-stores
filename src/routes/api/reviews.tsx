import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { getApprovedProductReviews, submitProductReview } from "@/lib/database.server";
import { hasSameOrigin } from "@/lib/admin-auth.server";

const reviewSchema = z.object({
  productId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  customerName: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(1200),
  website: z.string().max(0).optional(),
}).strict();

export const Route = createFileRoute("/api/reviews")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const productId = new URL(request.url).searchParams.get("productId");
        const parsedId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).safeParse(productId);
        if (!parsedId.success) return Response.json({ error: "A valid product is required." }, { status: 400 });
        try {
          const reviews = await getApprovedProductReviews(parsedId.data);
          return Response.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Product reviews could not be loaded.", error);
          return Response.json({ error: "Reviews could not be loaded." }, { status: 503 });
        }
      },
      POST: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Review details could not be read." }, { status: 400 });
        }
        const parsed = reviewSchema.safeParse(body);
        if (!parsed.success) return Response.json({ error: "Enter your name, a rating, and a review of at least 10 characters." }, { status: 400 });
        if (parsed.data.website) return Response.json({ error: "Review could not be submitted." }, { status: 400 });
        try {
          await submitProductReview(parsed.data);
          return Response.json({ submitted: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Product review could not be submitted.", error);
          return Response.json({ error: "Review could not be submitted. Please try again." }, { status: 503 });
        }
      },
    },
  },
});
