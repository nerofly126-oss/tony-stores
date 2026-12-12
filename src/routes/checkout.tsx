import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Download, ExternalLink, LoaderCircle, Share2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { formatPrice, getProduct } from "@/lib/catalog";
import { bankTransferDetails, createOrderReference, type BankAccountDetails } from "@/lib/checkout";
import { loadStoreBankDetails } from "@/lib/store-settings.functions";
import { CartPageSkeleton } from "@/components/page-skeletons";
import { toast } from "sonner";

type InvoiceCustomer = { name: string; phone: string; address: string; payerName: string };
type InvoicePayload = {
  orderReference: string;
  createdAt: string;
  customer: InvoiceCustomer;
  items: { name: string; variant: string; quantity: number; unitPrice: number }[];
  deliveryFee: number;
  transferAccount: { bankName: string; accountName: string; accountNumber: string };
};
type CheckoutProgress = { customer: InvoiceCustomer; confirmDeadline: number | null; pendingInvoice: InvoicePayload | null; shareMessage: string; showInvoiceActions: boolean };
const CHECKOUT_PROGRESS_KEY = "tony-stores-checkout-progress-v1";
const CUSTOMER_DETAILS_KEY = "tony-stores-customer-details-v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInvoiceCustomer(value: unknown): value is InvoiceCustomer {
  return isRecord(value) && typeof value.name === "string" && typeof value.phone === "string" && typeof value.address === "string" && typeof value.payerName === "string";
}

function isInvoicePayload(value: unknown): value is InvoicePayload {
  return isRecord(value) && typeof value.orderReference === "string" && typeof value.createdAt === "string" && isInvoiceCustomer(value.customer) && Array.isArray(value.items) && value.items.every((item: unknown) => isRecord(item) && typeof item.name === "string" && typeof item.variant === "string" && typeof item.quantity === "number" && typeof item.unitPrice === "number") && typeof value.deliveryFee === "number" && isRecord(value.transferAccount) && typeof value.transferAccount.bankName === "string" && typeof value.transferAccount.accountName === "string" && typeof value.transferAccount.accountNumber === "string";
}

async function requestInvoicePdf(payload: InvoicePayload) {
  const response = await fetch("/api/invoice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!response.ok) throw new Error("The invoice could not be created. Please retry.");
  const blob = await response.blob();
  if (blob.type !== "application/pdf" || blob.size < 500) throw new Error("The invoice service returned an invalid PDF. Please retry.");
  return new File([blob], `${payload.orderReference}.pdf`, { type: "application/pdf" });
}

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

async function copyAccountNumber(accountNumber: string) {
  try {
    await navigator.clipboard.writeText(accountNumber);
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

function invoiceMessage(payload: InvoicePayload) {
  const itemLines = payload.items.map((item) => `- ${item.name} (${item.variant}) x${item.quantity}: ${formatPrice(item.unitPrice * item.quantity)}`);
  const subtotal = payload.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  return [
    `Hello TONY STORES, please review my bank transfer order ${payload.orderReference}.`,
    `Customer: ${payload.customer.name}`,
    `Phone: ${payload.customer.phone}`,
    `Transfer sender name: ${payload.customer.payerName}`,
    `Delivery address: ${payload.customer.address}`,
    "Items:",
    ...itemLines,
    `Items subtotal: ${formatPrice(subtotal)}`,
    `Delivery fee: ${formatPrice(payload.deliveryFee)}`,
    `Total transferred: ${formatPrice(subtotal + payload.deliveryFee)}`,
    "Payment is awaiting store verification. The order invoice PDF is attached.",
  ].join("\n");
}

function CheckoutPage() {
  const { items, total, clear, ready: cartReady } = useCart();
  const [bankDetails, setBankDetails] = useState<BankAccountDetails>(bankTransferDetails);
  const [customer, setCustomer] = useState<InvoiceCustomer>({ name: "", phone: "", address: "", payerName: "" });
  const [rememberDetails, setRememberDetails] = useState(false);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [confirmDeadline, setConfirmDeadline] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(30);
  const [invoicePayload, setInvoicePayload] = useState<InvoicePayload | null>(null);
  const [invoiceGenerating, setInvoiceGenerating] = useState(false);
  const [sharingInvoice, setSharingInvoice] = useState(false);
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [showInvoiceActions, setShowInvoiceActions] = useState(false);
  const [orderReference, setOrderReference] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const deliveryFee = bankTransferDetails.deliveryFee;
  const orderTotal = total + deliveryFee;

  useEffect(() => {
    let cancelled = false;
    loadStoreBankDetails().then((details) => {
      if (!cancelled) setBankDetails(details);
    }).catch((error: unknown) => {
      console.error("Could not load checkout bank details.", error);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function restoreProgress() {
      try {
        const savedCustomer = localStorage.getItem(CUSTOMER_DETAILS_KEY);
        if (savedCustomer) {
          const parsed: unknown = JSON.parse(savedCustomer);
          if (isRecord(parsed) && typeof parsed.name === "string" && typeof parsed.phone === "string" && typeof parsed.address === "string") {
            setCustomer({ name: parsed.name, phone: parsed.phone, address: parsed.address, payerName: "" });
            setRememberDetails(true);
          }
        }
        const savedProgress = sessionStorage.getItem(CHECKOUT_PROGRESS_KEY);
        if (savedProgress) {
          const parsed: unknown = JSON.parse(savedProgress);
          if (isRecord(parsed)) {
            if (isInvoiceCustomer(parsed.customer)) setCustomer(parsed.customer);
            if (typeof parsed.confirmDeadline === "number" || parsed.confirmDeadline === null) setConfirmDeadline(parsed.confirmDeadline);
            if (typeof parsed.shareMessage === "string") setShareMessage(parsed.shareMessage);
            if (typeof parsed.showInvoiceActions === "boolean") setShowInvoiceActions(parsed.showInvoiceActions);
            if (isInvoicePayload(parsed.pendingInvoice)) {
              setInvoicePayload(parsed.pendingInvoice);
              setOrderReference(parsed.pendingInvoice.orderReference);
              setInvoiceGenerating(true);
              try {
                const file = await requestInvoicePdf(parsed.pendingInvoice);
                if (!cancelled) setInvoiceFile(file);
              } catch (error) {
                if (!cancelled) setShareError(error instanceof Error ? error.message : "The invoice could not be restored. Please retry.");
              } finally {
                if (!cancelled) setInvoiceGenerating(false);
              }
            }
          }
        }
      } catch {
        if (!cancelled) setShareError("Saved checkout progress could not be restored. You can continue and try again.");
      } finally {
        if (!cancelled) setCheckoutReady(true);
      }
    }
    void restoreProgress();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!checkoutReady) return;
    try {
      const progress: CheckoutProgress = { customer, confirmDeadline, pendingInvoice: invoicePayload, shareMessage, showInvoiceActions };
      sessionStorage.setItem(CHECKOUT_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      setShareError("This browser could not save checkout progress for reload recovery.");
    }
  }, [checkoutReady, customer, confirmDeadline, invoicePayload, shareMessage, showInvoiceActions]);

  useEffect(() => {
    if (!checkoutReady) return;
    try {
      if (rememberDetails) {
        localStorage.setItem(CUSTOMER_DETAILS_KEY, JSON.stringify({ name: customer.name, phone: customer.phone, address: customer.address }));
      } else {
        localStorage.removeItem(CUSTOMER_DETAILS_KEY);
      }
    } catch {
      setShareError("This browser could not save your details on this device.");
    }
  }, [checkoutReady, customer, rememberDetails]);

  useEffect(() => {
    if (confirmDeadline === null) return undefined;
    const updateCountdown = () => setSecondsRemaining(Math.max(0, Math.ceil((confirmDeadline - Date.now()) / 1000)));
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 250);
    return () => window.clearInterval(timer);
  }, [confirmDeadline]);

  async function beginTransferConfirmation() {
    if (confirmDeadline !== null || !formRef.current?.reportValidity()) return;
    const createdAt = new Date();
    const newOrderReference = createOrderReference(createdAt);
    const payload: InvoicePayload = {
      orderReference: newOrderReference,
      createdAt: createdAt.toISOString(),
      customer,
      items: items.flatMap((item) => {
        const product = getProduct(item.productId);
        return product ? [{ name: product.name, variant: item.variant, quantity: item.quantity, unitPrice: product.price }] : [];
      }),
      deliveryFee,
      transferAccount: bankDetails,
    };
    const message = invoiceMessage(payload);
    setSecondsRemaining(30);
    setConfirmDeadline(Date.now() + 30_000);
    setInvoicePayload(payload);
    setOrderReference(newOrderReference);
    setShareMessage(message);
    setInvoiceFile(null);
    setShareError("");
    setInvoiceGenerating(true);
    try {
      setInvoiceFile(await requestInvoicePdf(payload));
    } catch (error) {
      setShareError(error instanceof Error ? error.message : "The invoice could not be created. Please retry.");
    } finally {
      setInvoiceGenerating(false);
    }
  }

  async function retryInvoiceGeneration() {
    if (!invoicePayload || invoiceGenerating) return;
    setInvoiceGenerating(true);
    setShareError("");
    try {
      setInvoiceFile(await requestInvoicePdf(invoicePayload));
    } catch (error) {
      setShareError(error instanceof Error ? error.message : "The invoice could not be created. Please retry.");
    } finally {
      setInvoiceGenerating(false);
    }
  }

  async function confirmTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (secondsRemaining > 0 || invoiceGenerating || sharingInvoice || !invoiceFile || !invoicePayload || !formRef.current?.reportValidity()) return;
    setShowInvoiceActions(true);
    const supportsFileShare = navigator.share !== undefined && navigator.canShare?.({ files: [invoiceFile] }) === true;
    if (!supportsFileShare) {
      downloadInvoice(invoiceFile);
      openWhatsAppWithOrder(shareMessage);
      clear();
      setShareError("The invoice PDF was downloaded and WhatsApp opened with your order details. Attach the downloaded PDF in WhatsApp.");
      return;
    }

    setSharingInvoice(true);
    try {
      const result = await shareInvoiceToWhatsApp(invoiceFile, shareMessage, invoicePayload.orderReference);
      if (result === "shared") {
        clear();
        sessionStorage.removeItem(CHECKOUT_PROGRESS_KEY);
      }
      if (result === "unsupported") setShareError("This browser cannot share PDF files. Open checkout on a phone browser that supports file sharing to send the invoice and order together.");
      if (result === "cancelled") setShareError("Sharing was cancelled. Use the button below to try again.");
      if (result === "failed") setShareError("The invoice could not be shared. Check your browser permissions and try again.");
    } finally {
      setSharingInvoice(false);
    }
  }

  async function retryInvoiceShare() {
    if (!invoiceFile || !invoicePayload || !orderReference) return;
    setShareError("");
    const supportsFileShare = navigator.share !== undefined && navigator.canShare?.({ files: [invoiceFile] }) === true;
    if (!supportsFileShare) {
      downloadInvoice(invoiceFile);
      openWhatsAppWithOrder(shareMessage);
      clear();
      setShareError("The invoice PDF was downloaded and WhatsApp opened with your order details. Attach the downloaded PDF in WhatsApp.");
      return;
    }
    setSharingInvoice(true);
    try {
      const result = await shareInvoiceToWhatsApp(invoiceFile, shareMessage, orderReference);
      if (result === "shared") {
        clear();
        sessionStorage.removeItem(CHECKOUT_PROGRESS_KEY);
      }
      if (result === "unsupported") setShareError("This browser cannot share PDF files. Open checkout on a phone browser that supports file sharing to send the invoice and order together.");
      if (result === "cancelled") setShareError("Sharing was cancelled. Use the button below to try again.");
      if (result === "failed") setShareError("The invoice could not be shared. Check your browser permissions and try again.");
    } finally {
      setSharingInvoice(false);
    }
  }

  if (!cartReady || !checkoutReady) return <CartPageSkeleton />;

  if (showInvoiceActions && invoiceGenerating) {
    return <main className="content-wrap checkout-page transfer-checkout-page"><section className="invoice-ready-panel" role="status"><LoaderCircle className="checkout-action-spinner" size={24} /><h1>Preparing your invoice</h1><p className="invoice-ready-copy">Your order progress is saved. The PDF is being generated.</p></section></main>;
  }

  if (showInvoiceActions && invoiceFile) {
    return <main className="content-wrap checkout-page transfer-checkout-page">
      <div className="checkout-topline"><Link className="back-link" aria-label="Back to products" title="Back to products" to="/" search={{ category: "All products", q: "" }} hash="catalog"><span className="back-link-arrow"><ArrowLeft size={15} /></span></Link><span>Order prepared</span></div>
      <section className="invoice-ready-panel">
        <span className="invoice-ready-check"><Share2 size={22} /></span>
        <h1>Send order to WhatsApp</h1>
        <p className="invoice-ready-reference">Order {orderReference}</p>
        <p className="invoice-ready-copy">The invoice PDF and order details will be shared together. Choose WhatsApp in your device's share sheet, then send the message. Payment remains pending until the store verifies the transfer.</p>
        <div className="invoice-ready-actions">
          <Button className="transfer-confirm-button" disabled={sharingInvoice} onClick={() => { void retryInvoiceShare(); }}>{sharingInvoice ? <><LoaderCircle className="checkout-action-spinner" size={17} /> Opening share sheet</> : <><Share2 size={17} /> Share invoice and order together</>}</Button>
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
            <label className="remember-details-option"><input type="checkbox" checked={rememberDetails} onChange={(event) => setRememberDetails(event.target.checked)} /><span>Remember my name, phone and delivery address on this device</span></label>
          </div>
        </section>

        <section className="transfer-panel">
          <div className="transfer-section-heading"><span>2</span><div><h2>Transfer the order total</h2><p>Make one transfer to the account below, then mark it as sent.</p></div></div>
          <div className="transfer-bank-card">
            <div><span>Bank</span><strong>{bankDetails.bankName}</strong></div>
            <div><span>Account name</span><strong>{bankDetails.accountName}</strong></div>
            <div className="transfer-account-number"><span>Account number</span><strong>{bankDetails.accountNumber}</strong><Button type="button" variant="outline" size="icon" aria-label="Copy account number" onClick={() => { void copyAccountNumber(bankDetails.accountNumber); }}><Copy size={15} /></Button></div>
            <div className="transfer-amount"><span>Amount to transfer</span><strong>{formatPrice(orderTotal)}</strong></div>
          </div>
          <div className="transfer-form-grid transfer-sender-grid">
            <label>Name on bank transfer<input autoComplete="name" required value={customer.payerName} onChange={(event) => setCustomer({ ...customer, payerName: event.target.value })} /><small>Enter the account holder name the store should look for.</small></label>
          </div>
          <Button type="button" className="transfer-mark-button" onClick={() => { void beginTransferConfirmation(); }} disabled={confirmDeadline !== null}>
          {invoiceGenerating && confirmDeadline !== null ? <><LoaderCircle className="checkout-action-spinner" size={16} /> Preparing invoice</> : confirmDeadline !== null ? <><Check size={17} /> Transfer marked</> : <><Check size={17} /> I've made the transfer</>}
          </Button>
          {confirmDeadline !== null && <p className="transfer-countdown-note" role="status">Make your payment now. Awaiting confirmation for 30 seconds{secondsRemaining > 0 ? ` · ${secondsRemaining}s remaining` : " · Ready to confirm"}.</p>}
          {shareError && <p className="transfer-status-note" role="alert">{shareError}</p>}
          {invoicePayload && !invoiceFile && !invoiceGenerating && <Button type="button" variant="outline" className="invoice-retry-button" onClick={() => { void retryInvoiceGeneration(); }}>Retry invoice generation</Button>}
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
        <Button type="submit" className="transfer-confirm-button" disabled={confirmDeadline === null || secondsRemaining > 0 || invoiceGenerating || sharingInvoice || !invoiceFile}>
          {invoiceGenerating ? <><LoaderCircle className="checkout-action-spinner" size={17} /> Preparing invoice</> : sharingInvoice ? <><LoaderCircle className="checkout-action-spinner" size={17} /> Opening share sheet</> : confirmDeadline === null ? "Confirm transfer" : secondsRemaining > 0 ? "Awaiting confirmation" : !invoiceFile ? "Invoice unavailable" : <><Share2 size={17} /> Share invoice & order</>}
        </Button>
        <p className="transfer-verification-note"><ExternalLink size={14} /> We generate the PDF invoice before confirmation. Share it with the order details together, or download it and attach it in WhatsApp.</p>
        <p className="transfer-status-note">Your order stays pending until the store verifies the transfer, amount, items, name and delivery address. Dispatch follows verification.</p>
      </aside>
    </form>
  </main>;
}
