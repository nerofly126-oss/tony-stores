export type InvoicePdfData = {
  orderReference: string;
  createdAt: string;
  customer: { name: string; phone: string; address: string; payerName: string };
  items: { name: string; variant: string; quantity: number; unitPrice: number }[];
  deliveryFee: number;
  transferAccount: { bankName: string; accountName: string; accountNumber: string };
};

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const LEFT = 45;
const RIGHT = PAGE_WIDTH - 45;
const WIDTH = RIGHT - LEFT;
const encoder = new TextEncoder();

function pdfText(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "?").replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function wrapText(value: string, maxLength: number) {
  const words = pdfText(value).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxLength && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function money(value: number) {
  return `NGN ${Math.round(value).toLocaleString("en-US")}`;
}

function makeContent(data: InvoicePdfData) {
  const commands: string[] = [];
  const text = (x: number, y: number, size: number, value: string, bold = false, color = "0.12 0.12 0.12") => {
    commands.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfText(value)}) Tj ET`);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color = "0.15 0.15 0.15", width = 0.6) => {
    commands.push(`${color} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const rect = (x: number, y: number, w: number, h: number, fill: string, stroke?: string) => {
    commands.push(`${fill} rg ${stroke ? `${stroke} RG 0.6 w ` : ""}${x} ${y} ${w} ${h} re ${stroke ? "B" : "f"}`);
  };
  const writeWrapped = (x: number, y: number, value: string, maxLength: number, size = 9, leading = 12, bold = false, color = "0.2 0.2 0.2") => {
    const lines = wrapText(value, maxLength);
    lines.forEach((lineValue, index) => text(x, y - index * leading, size, lineValue, bold, color));
    return lines.length;
  };

  // Invoice masthead, in the high contrast style of the supplied reference.
  rect(LEFT, 687, WIDTH, 110, "0.05 0.05 0.05");
  rect(LEFT, 687, WIDTH * 0.48, 8, "0.05 0.05 0.05");
  text(LEFT + 25, 735, 39, "INVOICE", true, "1 1 1");
  text(RIGHT - 88, 746, 13, "TONY", true, "1 1 1");
  text(RIGHT - 88, 727, 13, "STORES", true, "1 1 1");

  const cellY = 626;
  const cellHeight = 50;
  const half = WIDTH / 2;
  rect(LEFT, cellY, half, cellHeight, "1 1 1", "0.12 0.12 0.12");
  rect(LEFT + half, cellY, half, cellHeight, "1 1 1", "0.12 0.12 0.12");
  text(LEFT + 18, cellY + 30, 9, "INVOICE DATE", true);
  const created = new Date(data.createdAt);
  text(LEFT + 18, cellY + 14, 10, Number.isNaN(created.valueOf()) ? "Date unavailable" : created.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric", timeZone: "Africa/Lagos" }));
  text(LEFT + half + 18, cellY + 30, 9, "ORDER REFERENCE", true);
  text(LEFT + half + 18, cellY + 14, 10, data.orderReference);

  rect(LEFT, 580, WIDTH, 27, "0.05 0.05 0.05");
  text(LEFT + 12, 589, 11, "INVOICE TO", true, "1 1 1");
  rect(LEFT, 508, WIDTH, 72, "1 1 1", "0.12 0.12 0.12");
  text(LEFT + 12, 554, 19, data.customer.name, true);
  const addressLines = writeWrapped(LEFT + 12, 535, `${data.customer.phone}  |  ${data.customer.address}`, 86, 9, 12);
  text(LEFT + 12, 519 - Math.max(0, addressLines - 1) * 11, 8, `Transfer sender: ${data.customer.payerName}`, false, "0.35 0.35 0.35");

  rect(LEFT, 462, WIDTH, 27, "0.05 0.05 0.05");
  text(LEFT + 12, 471, 11, "INVOICE DETAILS", true, "1 1 1");
  const tableTop = 462;
  const headerBottom = tableTop - 25;
  const colItem = LEFT + 245;
  const colQty = LEFT + 300;
  const colPrice = LEFT + 395;
  rect(LEFT, headerBottom, WIDTH, 25, "0.05 0.05 0.05");
  text(LEFT + 8, headerBottom + 8, 8, "ITEM", true, "1 1 1");
  text(colItem + 13, headerBottom + 8, 8, "QTY", true, "1 1 1");
  text(colQty + 15, headerBottom + 8, 8, "PRICE", true, "1 1 1");
  text(colPrice + 15, headerBottom + 8, 8, "TOTAL", true, "1 1 1");
  const rowHeight = data.items.length > 7 ? 20 : 32;
  data.items.forEach((item, index) => {
    const top = headerBottom - index * rowHeight;
    const bottom = top - rowHeight;
    rect(LEFT, bottom, WIDTH, rowHeight, index % 2 === 0 ? "0.97 0.97 0.97" : "1 1 1", "0.72 0.72 0.72");
    line(colItem, bottom, colItem, top, "0.45 0.45 0.45", 0.45);
    line(colQty, bottom, colQty, top, "0.45 0.45 0.45", 0.45);
    line(colPrice, bottom, colPrice, top, "0.45 0.45 0.45", 0.45);
    text(LEFT + 8, bottom + (rowHeight > 25 ? 18 : 7), rowHeight > 25 ? 9 : 7, item.name.slice(0, 40));
    if (rowHeight > 25) text(LEFT + 8, bottom + 6, 7, item.variant.slice(0, 46), false, "0.4 0.4 0.4");
    text(colItem + 20, bottom + (rowHeight > 25 ? 11 : 7), 8, String(item.quantity));
    text(colQty + 7, bottom + (rowHeight > 25 ? 11 : 7), 8, money(item.unitPrice));
    text(colPrice + 7, bottom + (rowHeight > 25 ? 11 : 7), 8, money(item.unitPrice * item.quantity));
  });

  const rowsBottom = headerBottom - data.items.length * rowHeight;
  const subtotal = data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const totalsY = rowsBottom - 20;
  text(RIGHT - 185, totalsY, 9, "Items subtotal");
  text(RIGHT - 80, totalsY, 9, money(subtotal));
  text(RIGHT - 185, totalsY - 18, 9, "Delivery fee");
  text(RIGHT - 80, totalsY - 18, 9, money(data.deliveryFee));
  line(RIGHT - 190, totalsY - 28, RIGHT, totalsY - 28, "0.2 0.2 0.2", 0.7);
  text(RIGHT - 185, totalsY - 45, 9, "TOTAL TO TRANSFER", true);
  text(RIGHT - 76, totalsY - 45, 9, money(subtotal + data.deliveryFee), true);

  const paymentY = Math.max(100, totalsY - 102);
  line(LEFT, paymentY + 50, RIGHT, paymentY + 50, "0.12 0.12 0.12", 1);
  text(LEFT, paymentY + 34, 9, "PAYMENT INFORMATION", true);
  text(LEFT + 260, paymentY + 34, 9, "TONY STORES", true);
  text(LEFT, paymentY + 18, 8, `Bank: ${data.transferAccount.bankName}`);
  text(LEFT, paymentY + 5, 8, `Account name: ${data.transferAccount.accountName}`);
  text(LEFT, paymentY - 8, 8, `Account number: ${data.transferAccount.accountNumber}`);
  text(LEFT + 260, paymentY + 18, 8, `Order: ${data.orderReference}`);
  text(LEFT + 260, paymentY + 5, 8, "Payment status: Awaiting verification");
  text(LEFT, 42, 7, "This invoice is an order record, not proof of payment. Dispatch follows store verification.", false, "0.38 0.38 0.38");
  return commands.join("\n");
}

export function generateInvoicePdf(data: InvoicePdfData) {
  const stream = makeContent(data);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [5 0 R] /Count 1 >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>`,
    `<< /Length ${encoder.encode(stream).length} >>\nstream\n${stream}\nendstream`,
  ];
  let document = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(encoder.encode(document).length);
    document += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = encoder.encode(document).length;
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { document += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return encoder.encode(document);
}
