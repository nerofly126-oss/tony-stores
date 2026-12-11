import json
import os
import re
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


MAX_BODY_BYTES = 64 * 1024


def clean_text(value, field, maximum=300):
    if not isinstance(value, str):
        raise ValueError(f"{field} must be text")
    value = " ".join(value.split())
    if not value or len(value) > maximum:
        raise ValueError(f"{field} is required and must be under {maximum} characters")
    return value


def money(value):
    return f"NGN {value:,.0f}"


def build_invoice(payload):
    if not isinstance(payload, dict):
        raise ValueError("Invoice data must be an object")

    reference = clean_text(payload.get("orderReference"), "orderReference", 50)
    if re.fullmatch(r"TS-\d{8}-[A-Z0-9]{6}", reference) is None:
        raise ValueError("Order reference is invalid")
    customer = payload.get("customer")
    account = payload.get("transferAccount")
    items = payload.get("items")
    if not isinstance(customer, dict) or not isinstance(account, dict):
        raise ValueError("Customer and transfer account details are required")
    if not isinstance(items, list) or not items or len(items) > 50:
        raise ValueError("Invoice must contain between 1 and 50 items")

    customer_name = clean_text(customer.get("name"), "customer name", 120)
    phone = clean_text(customer.get("phone"), "customer phone", 40)
    address = clean_text(customer.get("address"), "delivery address", 500)
    payer_name = clean_text(customer.get("payerName"), "transfer sender name", 120)
    bank = clean_text(account.get("bankName"), "bank name", 80)
    account_name = clean_text(account.get("accountName"), "account name", 120)
    account_number = clean_text(account.get("accountNumber"), "account number", 30)

    normalized_items = []
    subtotal = 0
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Invalid item details")
        name = clean_text(item.get("name"), "product name", 160)
        variant = clean_text(item.get("variant"), "product option", 100)
        quantity = item.get("quantity")
        unit_price = item.get("unitPrice")
        if not isinstance(quantity, int) or quantity < 1 or quantity > 99:
            raise ValueError("Item quantity must be between 1 and 99")
        if not isinstance(unit_price, int) or unit_price < 0:
            raise ValueError("Item price is invalid")
        line_total = unit_price * quantity
        subtotal += line_total
        normalized_items.append((name, variant, quantity, unit_price, line_total))

    delivery_fee = payload.get("deliveryFee")
    if not isinstance(delivery_fee, int) or delivery_fee < 0:
        raise ValueError("Delivery fee is invalid")

    created_value = payload.get("createdAt")
    try:
        created_at = datetime.fromisoformat(created_value.replace("Z", "+00:00"))
        created_text = created_at.strftime("%d %b %Y, %H:%M")
    except (AttributeError, TypeError, ValueError):
        created_text = datetime.now().strftime("%d %b %Y, %H:%M")

    styles = getSampleStyleSheet()
    title = ParagraphStyle("InvoiceTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=38, leading=43, alignment=TA_LEFT, textColor=colors.white)
    body = ParagraphStyle("InvoiceBody", parent=styles["BodyText"], fontName="Helvetica", fontSize=9, leading=13, textColor=colors.HexColor("#222222"))
    small = ParagraphStyle("InvoiceSmall", parent=body, fontSize=8, leading=11, textColor=colors.HexColor("#555555"))
    section = ParagraphStyle("InvoiceSection", parent=body, fontName="Helvetica-Bold", fontSize=12, leading=16, textColor=colors.white, alignment=TA_LEFT)
    section_center = ParagraphStyle("InvoiceSectionCenter", parent=section, alignment=1)
    right = ParagraphStyle("InvoiceRight", parent=body, alignment=TA_RIGHT)
    centered = ParagraphStyle("InvoiceCentered", parent=body, alignment=1)
    customer_name_style = ParagraphStyle("InvoiceCustomer", parent=body, fontName="Helvetica-Bold", fontSize=19, leading=23, alignment=1)

    page_width = A4[0] - 36 * mm
    dark_band = colors.HexColor("#111111")
    story = []
    banner = Table([[Paragraph("INVOICE", title), Paragraph("TONY<br/>STORES", ParagraphStyle("StoreMark", parent=body, fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=colors.white, alignment=TA_RIGHT))]], colWidths=[page_width * 0.78, page_width * 0.22], rowHeights=[39 * mm])
    banner.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), dark_band), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 10 * mm), ("RIGHTPADDING", (0, 0), (-1, -1), 10 * mm), ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    story.extend([banner, Spacer(1, 0)])
    meta = Table([
        [Paragraph(f"<b>INVOICE DATE</b><br/>{escape(created_text)}", centered), Paragraph(f"<b>ORDER REFERENCE</b><br/>{escape(reference)}", centered)],
    ], colWidths=[page_width / 2, page_width / 2], rowHeights=[22 * mm])
    meta.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.6, dark_band), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6)]))
    invoice_to = Table([[Paragraph("INVOICE TO", section_center)]], colWidths=[page_width], rowHeights=[11 * mm])
    invoice_to.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), dark_band), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    customer_block = Table([
        [Paragraph(escape(customer_name), customer_name_style)],
        [Paragraph(f"{escape(phone)} &nbsp;&nbsp; | &nbsp;&nbsp; {escape(address)}", centered)],
        [Paragraph(f"Transfer sender: {escape(payer_name)}", centered)],
    ], colWidths=[page_width], style=TableStyle([("BOX", (0, 0), (-1, -1), 0.6, dark_band), ("LINEBELOW", (0, 0), (-1, 0), 0.5, dark_band), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("TOPPADDING", (0, 0), (-1, 0), 8), ("BOTTOMPADDING", (0, 0), (-1, 0), 8), ("TOPPADDING", (0, 1), (-1, -1), 6), ("BOTTOMPADDING", (0, 1), (-1, -1), 6)]))
    story.extend([meta, Spacer(1, 8 * mm), invoice_to, customer_block, Spacer(1, 11 * mm)])
    items_band = Table([[Paragraph("INVOICE DETAILS", section_center)]], colWidths=[page_width], rowHeights=[11 * mm])
    items_band.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), dark_band), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    story.append(items_band)

    header_style = ParagraphStyle("InvoiceTableHead", parent=small, fontName="Helvetica-Bold", textColor=colors.white, alignment=TA_LEFT)
    header_right = ParagraphStyle("InvoiceTableHeadRight", parent=header_style, alignment=TA_RIGHT)
    table_rows = [[Paragraph("ITEM", header_style), Paragraph("QTY", header_right), Paragraph("PRICE", header_right), Paragraph("TOTAL", header_right)]]
    for name, variant, quantity, unit_price, line_total in normalized_items:
        table_rows.append([Paragraph(f"{escape(name)}<br/><font color='#777777'>{escape(variant)}</font>", body), Paragraph(str(quantity), centered), Paragraph(money(unit_price), right), Paragraph(money(line_total), right)])
    item_table = Table(table_rows, colWidths=[page_width * 0.49, page_width * 0.12, page_width * 0.19, page_width * 0.20], repeatRows=1, hAlign="LEFT")
    item_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), dark_band),
        ("GRID", (0, 0), (-1, -1), 0.5, dark_band),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7), ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(item_table)

    total = subtotal + delivery_fee
    totals = [
        [Paragraph("Items subtotal", body), Paragraph(money(subtotal), right)],
        [Paragraph("Delivery fee", body), Paragraph(money(delivery_fee), right)],
        [Paragraph("<b>TOTAL TO TRANSFER</b>", body), Paragraph(f"<b>{money(total)}</b>", right)],
    ]
    total_table = Table(totals, colWidths=[54 * mm, 28 * mm], hAlign="RIGHT")
    total_table.setStyle(TableStyle([("LINEABOVE", (0, 2), (-1, 2), 0.8, colors.HexColor("#222222")), ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    story.extend([Spacer(1, 7 * mm), total_table, Spacer(1, 10 * mm)])
    payment_title = ParagraphStyle("InvoicePaymentTitle", parent=body, fontName="Helvetica-Bold", fontSize=10, leading=14)
    payment_info = Table([
        [Paragraph("PAYMENT INFORMATION", payment_title), Paragraph("TONY STORES", payment_title)],
        [Paragraph(f"Bank: {escape(bank)}<br/>Account name: {escape(account_name)}<br/>Account number: {escape(account_number)}<br/><br/><b>Amount to transfer: {money(total)}</b>", body), Paragraph(f"Order: {escape(reference)}<br/>Contact: WhatsApp +234 813 104 7483<br/><br/><b>Payment status: Awaiting verification</b>", body)],
    ], colWidths=[page_width / 2, page_width / 2])
    payment_info.setStyle(TableStyle([("LINEABOVE", (0, 0), (-1, 0), 1, dark_band), ("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 10), ("TOPPADDING", (0, 0), (-1, -1), 7), ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    story.extend([payment_info, Spacer(1, 6 * mm), Paragraph("This invoice records the order and transfer declaration. It is not proof of payment. The store must verify the bank transaction, customer name, amount, items, and delivery address before dispatch.", small)])

    response_buffer = BytesIO()
    document = SimpleDocTemplate(response_buffer, pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm, topMargin=17 * mm, bottomMargin=17 * mm, title=f"TONY STORES Invoice {reference}", author="TONY STORES")
    document.build(story)
    return response_buffer.getvalue(), reference


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > MAX_BODY_BYTES:
                raise ValueError("Request body size is invalid")
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
            pdf, reference = build_invoice(payload)
            self.send_response(200)
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Disposition", f'attachment; filename="{reference}.pdf"')
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(pdf)))
            self.end_headers()
            self.wfile.write(pdf)
        except (ValueError, json.JSONDecodeError, UnicodeDecodeError) as error:
            body = json.dumps({"error": str(error)}).encode("utf-8")
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        except Exception:
            body = b'{"error":"Invoice generation failed"}'
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    def do_GET(self):
        self.send_response(405)
        self.send_header("Allow", "POST")
        self.end_headers()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"Invoice API listening on http://127.0.0.1:{port}/api/invoice", flush=True)
    HTTPServer(("127.0.0.1", port), handler).serve_forever()
