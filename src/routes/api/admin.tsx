import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { adminIsConfigured, clearAdminCookie, createAdminCookie, hasAdminSession, hasSameOrigin, verifyAdminPassword } from "@/lib/admin-auth.server";

const loginSchema = z.object({ password: z.string().min(1).max(200) }).strict();

export const Route = createFileRoute("/api/admin")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: ({ request }) => Response.json({ configured: adminIsConfigured(), authenticated: hasAdminSession(request) }, { headers: { "Cache-Control": "no-store" } }),
      POST: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!adminIsConfigured()) return Response.json({ error: "Admin setup is incomplete. Add the database, Cloudinary, and admin environment variables." }, { status: 503 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Enter the admin password." }, { status: 400 });
        }
        const input = loginSchema.safeParse(body);
        if (!input.success || !verifyAdminPassword(input.data.password)) return Response.json({ error: "That password is incorrect." }, { status: 401 });
        return Response.json({ authenticated: true }, { headers: { "Set-Cookie": createAdminCookie(), "Cache-Control": "no-store" } });
      },
      DELETE: ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        return Response.json({ authenticated: false }, { headers: { "Set-Cookie": clearAdminCookie(), "Cache-Control": "no-store" } });
      },
    },
  },
});
