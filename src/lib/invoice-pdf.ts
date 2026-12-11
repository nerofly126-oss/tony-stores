import type { Product } from "@/lib/catalog";
import type { CheckoutItem } from "@/lib/checkout";

export type InvoiceCustomer = {
  name: string;
  phone: string;
  address: string;
  payerName: string;
};

type InvoiceRow = { text: string; size?: number; bold?: boolean; gap?: number };

function safePdfText(value: string) {
  return value.normalize("NFKD").replace(/[^\x20-\x7E]/g, "?").replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function wrapText(value: string, width = 76) {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function money(value: number) {
  return `NGN ${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(value)}`;
}

export function createInvoicePdf(input: {
  orderReference: string;
  createdAt: Date;
  customer: InvoiceCustomer;
  items: CheckoutItem[];
  products: Product[];
  subtotal: number;
  deliveryFee: number;
  transferAccount: { bankName: string; accountName: string; accountNumber: string };
}) {
  const productMap = new Map(input.products.map((product) => [product.id, product]));
  const rows: InvoiceRow[] = [
    { text: "TONY STORES", size: 25, bold: true, gap: 5 },
    { text: "BANK TRANSFER ORDER INVOICE", size: 11, bold: true, gap: 15 },
    { text: `Order reference: ${input.orderReference}`, bold: true },
    { text: `Date: ${input.createdAt.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}`, gap: 12 },
    { text: `TRANSFER TO: ${input.transferAccount.bankName} - ${input.transferAccount.accountName} - ${input.transferAccount.accountNumber}`, gap: 12 },
    { text: "CUSTOMER", size: 11, bold: true, gap: 4 },
    { text: `Name: ${input.customer.name}` },
    { text: `Phone: ${input.customer.phone}` },
    ...wrapText(`Delivery address: ${input.customer.address}`).map((text) => ({ text })),
    { text: `Transfer sender name: ${input.customer.payerName}` },
    { text: "", gap: 10 },
    { text: "ORDER ITEMS", size: 11, bold: true, gap: 7 },
  ];

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    if (!product) continue;
    rows.push({ text: `${product.name} (${item.variant}) - Qty ${item.quantity}`, bold: true, gap: 2 });
    rows.push({ text: `${money(product.price)} each  |  Line total: ${money(product.price * item.quantity)}`, gap: 8 });
  }

  rows.push(
    { text: "", gap: 7 },
    { text: `Items subtotal: ${money(input.subtotal)}` },
    { text: `Delivery fee: ${money(input.deliveryFee)}` },
    { text: `TOTAL TO TRANSFER: ${money(input.subtotal + input.deliveryFee)}`, size: 14, bold: true, gap: 15 },
    { text: "PAYMENT STATUS: AWAITING MANUAL VERIFICATION", size: 10, bold: true, gap: 7 },
    ...wrapText("This invoice records the order and the customer's transfer declaration. It is not proof of payment. The store will verify the bank transaction, customer name, amount, items, and delivery address before dispatch."),
    { text: "", gap: 9 },
    { text: "Please contact TONY STORES on WhatsApp with this invoice for order review." },
  );

  const pages: InvoiceRow[][] = [[]];
  let pageHeight = 744;
  for (const row of rows) {
    const height = (row.size ?? 10) + 4 + (row.gap ?? 5);
    if (pageHeight - height < 55) {
      pages.push([]);
      pageHeight = 744;
    }
    pages[pages.length - 1]?.push(row);
    pageHeight -= height;
  }

  const objects: string[] = [];
  const addObject = (value: string) => { objects.push(value); return objects.length; };
  const catalogId = addObject("");
  const pagesId = addObject("");
  const regularFontId = 3 + pages.length * 2;
  const boldFontId = regularFontId + 1;
  const pageIds: number[] = [];
  for (const page of pages) {
    const pageId = objects.length + 1;
    const streamId = pageId + 1;
    pageIds.push(pageId);
    let y = 744;
    const commands = ["0.08 0.08 0.08 rg", "54 704 m 558 704 l S"];
    for (const row of page) {
      const size = row.size ?? 10;
      y -= size + 4;
      commands.push(`BT /${row.bold ? "F2" : "F1"} ${size} Tf 54 ${y} Td (${safePdfText(row.text)}) Tj ET`);
      y -= row.gap ?? 1;
    }
    commands.push(`BT /F1 8 Tf 54 34 Td (${safePdfText(`${input.orderReference} - Page ${pages.indexOf(page) + 1} of ${pages.length}`)}) Tj ET`);
    const stream = commands.join("\n");
    addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${streamId} 0 R >>`);
    addObject(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}
