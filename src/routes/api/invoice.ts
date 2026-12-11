import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { generateInvoicePdf } from "@/lib/invoice-pdf";

const invoiceSchema = z.object({
  orderReference: z.string().regex(/^TS-\d{8}-[A-Z0-9]{6}$/),
  createdAt: z.string().datetime(),
  customer: z.object({
    name: z.string().min(1).max(120),
    phone: z.string().min(1).max(40),
    address: z.string().min(1).max(500),
    payerName: z.string().min(1).max(120),
  }),
  items: z.array(z.object({
    name: z.string().min(1).max(160),
    variant: z.string().min(1).max(100),
    quantity: z.number().int().min(1).max(99),
    unitPrice: z.number().int().nonnegative(),
  })).min(1).max(12),
  deliveryFee: z.number().int().nonnegative(),
  transferAccount: z.object({
    bankName: z.string().min(1).max(80),
    accountName: z.string().min(1).max(120),
    accountNumber: z.string().min(1).max(30),
  }),
}).strict();

const MAX_BODY_BYTES = 64 * 1024;

export const Route = createFileRoute("/api/invoice")({
  server: {
    handlers: {
      GET: () => new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } }),
      POST: async ({ request }) => {
        const body = await request.text();
        if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
          return Response.json({ error: "Invoice request is too large." }, { status: 413 });
        }

        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return Response.json({ error: "Invoice request is not valid JSON." }, { status: 400 });
        }

        const result = invoiceSchema.safeParse(input);
        if (!result.success) {
          return Response.json({ error: "Some order or customer details are missing or invalid." }, { status: 400 });
        }

        const pdf = generateInvoicePdf(result.data);
        return new Response(pdf, {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="${result.data.orderReference}.pdf"`,
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
