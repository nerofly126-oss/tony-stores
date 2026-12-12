import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";
import { hasAdminSession, hasSameOrigin } from "@/lib/admin-auth.server";
import { getStoreBankDetails, saveStoreBankDetails } from "@/lib/database.server";

const bankDetailsSchema = z.object({
  bankName: z.string().trim().min(1).max(80),
  accountName: z.string().trim().min(1).max(120),
  accountNumber: z.string().trim().min(1).max(30),
}).strict();

export const Route = createFileRoute("/api/admin/settings")({
  beforeLoad: () => { throw notFound(); },
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage store settings." }, { status: 401 });
        try {
          return Response.json({ bankDetails: await getStoreBankDetails() }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin bank details load failed.", error);
          return Response.json({ error: "Bank details could not be loaded." }, { status: 503 });
        }
      },
      PUT: async ({ request }) => {
        if (!hasSameOrigin(request)) return Response.json({ error: "Request origin could not be verified." }, { status: 403 });
        if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage store settings." }, { status: 401 });
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Bank details could not be read." }, { status: 400 });
        }
        const parsed = bankDetailsSchema.safeParse(body);
        if (!parsed.success) return Response.json({ error: "Enter a bank, account name, and account number." }, { status: 400 });
        try {
          await saveStoreBankDetails(parsed.data);
          return Response.json({ bankDetails: parsed.data }, { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          console.error("Admin bank details save failed.", error);
          return Response.json({ error: "Bank details could not be saved." }, { status: 503 });
        }
      },
    },
  },
});
