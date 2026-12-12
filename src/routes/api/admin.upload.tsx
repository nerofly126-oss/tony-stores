import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { hasAdminSession, hasSameOrigin } from "@/lib/admin-auth.server";
import { createProductUploadSignature } from "@/lib/cloudinary.server";

const uploadSchema = z.object({ productId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80) }).strict();

export const Route = createFileRoute("/api/admin/upload")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      POST: ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to upload product images." }, { status: 401 });
        return request.json().then((body: unknown) => {
          const parsed = uploadSchema.safeParse(body);
          if (!parsed.success) return Response.json({ error: "Product ID is invalid." }, { status: 400 });
          try {
            return Response.json(createProductUploadSignature(parsed.data.productId), { headers: { "Cache-Control": "no-store" } });
          } catch (error) {
            console.error("Cloudinary upload signature could not be created.", error);
            return Response.json({ error: "Cloudinary is not configured on the server." }, { status: 503 });
          }
        }).catch(() => Response.json({ error: "Upload request could not be read." }, { status: 400 }));
      },
    },
  },
});
