import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Download, ExternalLink, Share2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatPrice, getProduct, products } from "@/lib/catalog";
import { bankTransferDetails, createOrderReference } from "@/lib/checkout";
import { createInvoicePdf, type InvoiceCustomer } from "@/lib/invoice-pdf";
import { CartPageSkeleton } from "@/components/page-skeletons";
import { toast } from "sonner";

export const Route = createFileRoute("/checkout")({
  pendingMs: 100,
  pendingComponent: CartPageSkeleton,
  head: () => ({
    meta: [
      { title: "Bank Transfer Checkout | TONY STORES" },
      { name: "description", content: "Complete your TONY STORES order by bank transfer and send your order invoice for manual verification." },
      { property: "og:title", content: "Bank Transfer Checkout | TONY STORES" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tonystores.vercel.app/checkout" },
      { property: "og:image", content: "https://tonystores.vercel.app/favicon.png" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

async function copyAccountNumber() {
  try {
    await navigator.clipboard.writeText(bankTransferDetails.accountNumber);
    toast.success("Account number copied");
  } catch {
    toast.error("Could not copy account number");
  }
}

async function shareInvoiceToWhatsApp(file: File, message: string, orderReference: string) {
  if (!navigator.share || !navigator.canShare?.({ files: [file] })) return "unsupported" as const;
  try {
    await navigator.share({ files: [file], title: `TONY STORES order ${orderReference}`, text: message });
    return "shared" as const;
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" as const : "failed" as const;
  }
}

function downloadInvoice(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function openWhatsAppWithOrder(message: string) {
  const number = bankTransferDetails.whatsappNumber.replace(/\D/g, "");
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

function CheckoutPage() {
  const { items, total, clear } = useCart();
  const [customer, setCustomer] = useState<InvoiceCustomer>({ name: "", phone: "", address: "", payerName: "" });
  const [confirmDeadline, setConfirmDeadline] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(30);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [orderReference, setOrderReference] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const deliveryFee = bankTransferDetails.deliveryFee;
  const orderTotal = total + deliveryFee;

  useEffect(() => {
    if (confirmDeadline === null) return undefined;
    const updateCountdown = () => setSecondsRemaining(Math.max(0, Math.ceil((confirmDeadline - Date.now()) / 1000)));
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(timer);
  }, [confirmDeadline]);

  function beginTransferConfirmation() {
    if (!formRef.current?.reportValidity()) return;
    setSecondsRemaining(30);
    setConfirmDeadline(Date.now() + 30_000);
  }

  async function confirmTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (secondsRemaining > 0 || !formRef.current?.reportValidity()) return;

    const createdAt = new Date();
    const newOrderReference = createOrderReference(createdAt);
    const invoice = createInvoicePdf({ orderReference: newOrderReference, createdAt, customer, items, products, subtotal: total, deliveryFee, transferAccount: bankTransferDetails });
    const file = new File([invoice], `${newOrderReference}.pdf`, { type: "application/pdf" });
    setInvoiceFile(file);
    setOrderReference(newOrderReference);

    const itemLines = items.flatMap((item) => {
      const product = getProduct(item.productId);
      return product ? [`- ${product.name} (${item.variant}) x${item.quantity}: ${formatPrice(product.price * item.quantity)}`] : [];
    });
    const message = [
      `Hello TONY STORES, please review my bank transfer order ${newOrderReference}.`,
      `Customer: ${customer.name}`,
      `Phone: ${customer.phone}`,
      `Transfer sender name: ${customer.payerName}`,
      `Delivery address: ${customer.address}`,
      "Items:",
      ...itemLines,
      `Items subtotal: ${formatPrice(total)}`,
      `Delivery fee: ${formatPrice(deliveryFee)}`,
      `Total transferred: ${formatPrice(orderTotal)}`,
      "Payment is awaiting store verification. The order invoice PDF is attached.",
    ].join("\n");
    setShareMessage(message);
    const supportsFileShare = navigator.share !== undefined && navigator.canShare?.({ files: [file] }) === true;
    if (!supportsFileShare) {
      downloadInvoice(file);
      openWhatsAppWithOrder(message);
      clear();
      setShareError("The invoice PDF was downloaded and WhatsApp opened with your order details. Attach the downloaded PDF in WhatsApp.");
      return;
    }

    const result = await shareInvoiceToWhatsApp(file, message, newOrderReference);
    if (result === "shared") clear();
    if (result === "unsupported") setShareError("This browser cannot share PDF files. Open checkout on a phone browser that supports file sharing to send the invoice and order together.");
    if (result === "cancelled") setShareError("Sharing was cancelled. Use the button below to try again.");
    if (result === "failed") setShareError("The invoice could not be shared. Check your browser permissions and try again.");
  }

  async function retryInvoiceShare() {
    if (!invoiceFile || !orderReference) return;
    setShareError("");
    const supportsFileShare = navigator.share !== undefined && navigator.canShare?.({ files: [invoiceFile] }) === true;
    if (!supportsFileShare) {
      downloadInvoice(invoiceFile);
      openWhatsAppWithOrder(shareMessage);
      clear();
      setShareError("The invoice PDF was downloaded and WhatsApp opened with your order details. Attach the downloaded PDF in WhatsApp.");
      return;
    }
    const result = await shareInvoiceToWhatsApp(invoiceFile, shareMessage, orderReference);
    if (result === "shared") clear();
    if (result === "unsupported") setShareError("This browser cannot share PDF files. Open checkout on a phone browser that supports file sharing to send the invoice and order together.");
    if (result === "cancelled") setShareError("Sharing was cancelled. Use the button below to try again.");
    if (result === "failed") setShareError("The invoice could not be shared. Check your browser permissions and try again.");
  }

  if (invoiceFile) {
    return <main className="content-wrap checkout-page transfer-checkout-page">
      <div className="checkout-topline"><Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link><span>Order prepared</span></div>
      <section className="invoice-ready-panel">
        <span className="invoice-ready-check"><Share2 size={22} /></span>
        <h1>Send order to WhatsApp</h1>
        <p className="invoice-ready-reference">Order {orderReference}</p>
        <p className="invoice-ready-copy">The invoice PDF and order details will be shared together. Choose WhatsApp in your device's share sheet, then send the message. Payment remains pending until the store verifies the transfer.</p>
        <div className="invoice-ready-actions">
          <Button className="transfer-confirm-button" onClick={() => { void retryInvoiceShare(); }}><Share2 size={17} /> Share invoice and order together</Button>
          <Button variant="outline" onClick={() => downloadInvoice(invoiceFile)}><Download size={16} /> Download invoice PDF</Button>
        </div>
        {shareError && <p className="transfer-status-note" role="status">{shareError}</p>}
      </section>
    </main>;
  }

  if (items.length === 0) {
    return <main className="content-wrap checkout-page transfer-checkout-page">
      <div className="checkout-topline"><Link className="back-link" aria-label="Back to cart" title="Back to cart" to="/cart"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link></div>
      <div className="checkout-empty"><h1>Your cart is empty</h1><p>Add products before starting bank transfer checkout.</p><Button asChild className="mt-5"><Link to="/">Browse products</Link></Button></div>
    </main>;
  }

  return <main className="content-wrap checkout-page transfer-checkout-page">
    <div className="checkout-topline"><Link className="back-link" aria-label="Back to cart" title="Back to cart" to="/cart"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link><span>Secure order review</span></div>
    <h1 className="checkout-title">Bank transfer checkout</h1>
    <form ref={formRef} className="transfer-checkout-layout" onSubmit={confirmTransfer}>
      <div className="transfer-checkout-main">
        <section className="transfer-panel">
          <div className="transfer-section-heading"><span>1</span><div><h2>Delivery details</h2><p>We use these details to prepare your order and delivery.</p></div></div>
          <div className="transfer-form-grid">
            <label>Customer full name<input autoComplete="name" required value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>
            <label>Phone number<input type="tel" autoComplete="tel" required value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></label>
            <label className="transfer-form-wide">Delivery address, city and state<textarea autoComplete="street-address" rows={3} required value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} /></label>
          </div>
        </section>

        <section className="transfer-panel">
          <div className="transfer-section-heading"><span>2</span><div><h2>Transfer the order total</h2><p>Make one transfer to the account below, then mark it as sent.</p></div></div>
          <div className="transfer-bank-card">
            <div><span>Bank</span><strong>{bankTransferDetails.bankName}</strong></div>
            <div><span>Account name</span><strong>{bankTransferDetails.accountName}</strong></div>
            <div className="transfer-account-number"><span>Account number</span><strong>{bankTransferDetails.accountNumber}</strong><Button type="button" variant="outline" size="icon" aria-label="Copy account number" onClick={() => { void copyAccountNumber(); }}><Copy size={15} /></Button></div>
            <div className="transfer-amount"><span>Amount to transfer</span><strong>{formatPrice(orderTotal)}</strong></div>
          </div>
          <div className="transfer-form-grid transfer-sender-grid">
            <label>Name on bank transfer<input autoComplete="name" required value={customer.payerName} onChange={(event) => setCustomer({ ...customer, payerName: event.target.value })} /><small>Enter the account holder name the store should look for.</small></label>
          </div>
          <Button type="button" className="transfer-mark-button" onClick={beginTransferConfirmation} disabled={confirmDeadline !== null && secondsRemaining > 0}>
          {confirmDeadline !== null ? secondsRemaining > 0 ? `Transfer noted · ${secondsRemaining}s` : <><Check size={17} /> Transfer marked</> : <><Check size={17} /> I've made the transfer</>}
          </Button>
          {confirmDeadline !== null && <p className="transfer-countdown-note" role="status">Confirm available in {secondsRemaining}s.</p>}
        </section>
      </div>

      <aside className="transfer-order-summary">
        <h2>Order summary</h2>
        <div className="transfer-summary-products">{items.map((item) => {
          const product = getProduct(item.productId);
          if (!product) return null;
          return <div className="transfer-summary-product" key={`${item.productId}-${item.variant}`}>
            <img src={product.image} alt="" />
            <div><strong>{product.name}</strong><span>{item.variant} · Qty {item.quantity}</span></div>
            <b>{formatPrice(product.price * item.quantity)}</b>
          </div>;
        })}</div>
        <div className="transfer-summary-line"><span>Items subtotal</span><strong>{formatPrice(total)}</strong></div>
        <div className="transfer-summary-line"><span>Delivery</span><strong>{formatPrice(deliveryFee)}</strong></div>
        <div className="transfer-summary-total"><span>Total</span><strong>{formatPrice(orderTotal)}</strong></div>
        <Button type="submit" className="transfer-confirm-button" disabled={confirmDeadline === null || secondsRemaining > 0}>
          {confirmDeadline === null ? "Confirm transfer" : secondsRemaining > 0 ? `Confirm transfer · ${secondsRemaining}s` : <><Share2 size={17} /> Share invoice & order</>}
        </Button>
        <p className="transfer-verification-note"><ExternalLink size={14} /> After confirmation, your invoice downloads and WhatsApp opens with your order details. Attach the PDF there for review.</p>
        <p className="transfer-status-note">Your order stays pending until the store verifies the transfer, amount, items, name and delivery address. Dispatch follows verification.</p>
      </aside>
    </form>
  </main>;
}
