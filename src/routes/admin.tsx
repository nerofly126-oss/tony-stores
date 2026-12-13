import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Check, CloudUpload, LoaderCircle, LogOut, PackagePlus, Pencil, Search, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { categoryGroups, formatPrice, type Product, type ProductImage } from "@/lib/catalog";
import { useProductCatalog, useUpdateProductCatalog } from "@/lib/product-catalog";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { BrandLogo } from "@/components/brand-logo";
import type { BankAccountDetails } from "@/lib/checkout";
import { z } from "zod";

type UploadSignature = { cloudName: string; apiKey: string; timestamp: string; folder: string; publicId: string; signature: string };
type ProductDraft = { id: string; name: string; category: string; subcategory: string; price: string; originalPrice: string; tag: string; rating: string; description: string; features: string; colors: string };
type AdminReview = { id: string; productId: string; productName: string; customerName: string; rating: number; comment: string; status: "pending" | "approved"; createdAt: string };
type DeleteConfirmation = { kind: "product"; product: Product } | { kind: "review"; review: AdminReview };

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const productResponseSchema = z.object({
  id: z.string(), name: z.string(), category: z.string(), subcategory: z.string().optional(), price: z.number(), originalPrice: z.number().optional(), image: z.string(), imagePublicId: z.string().optional(), images: z.array(z.object({ url: z.string(), publicId: z.string().optional() })).optional(), tag: z.string(), rating: z.string(), description: z.string(), features: z.array(z.string()), colors: z.array(z.string()),
}).transform((product): Product => ({
  id: product.id,
  name: product.name,
  category: product.category,
  ...(product.subcategory ? { subcategory: product.subcategory } : {}),
  price: product.price,
  ...(product.originalPrice !== undefined ? { originalPrice: product.originalPrice } : {}),
  image: product.image,
  ...(product.imagePublicId ? { imagePublicId: product.imagePublicId } : {}),
  ...(product.images ? { images: product.images } : {}),
  tag: product.tag,
  rating: product.rating,
  description: product.description,
  features: product.features,
  colors: product.colors,
}));

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "TONY STORES" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
});

function responseError(value: unknown, fallback: string) {
  if (typeof value === "object" && value !== null && "error" in value && typeof value.error === "string") return value.error;
  return fallback;
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function draftFromProduct(product: Product | null): ProductDraft {
  if (!product) return { id: "", name: "", category: "Accessories", subcategory: "", price: "", originalPrice: "", tag: "", rating: "5.0", description: "", features: "", colors: "" };
  return { id: product.id, name: product.name, category: product.category, subcategory: product.subcategory ?? "", price: String(product.price), originalPrice: product.originalPrice ? String(product.originalPrice) : "", tag: product.tag, rating: product.rating, description: product.description, features: product.features.join("\n"), colors: product.colors.join(", ") };
}

async function readJson(response: Response): Promise<unknown> {
  try { return await response.json(); } catch { return null; }
}

async function loadProducts() {
  const response = await fetch("/api/admin/products", { headers: { Accept: "application/json" } });
  const result = await readJson(response);
  if (!response.ok) throw new Error(responseError(result, "Products could not be loaded."));
  if (typeof result !== "object" || result === null || !("products" in result) || !Array.isArray(result.products)) throw new Error("The product list response was invalid.");
  return z.array(productResponseSchema).parse(result.products);
}

async function loadBankDetails(): Promise<BankAccountDetails> {
  const response = await fetch("/api/admin/settings", { headers: { Accept: "application/json" } });
  const result = await readJson(response);
  if (!response.ok || typeof result !== "object" || result === null || !("bankDetails" in result)) throw new Error(responseError(result, "Bank details could not be loaded."));
  return z.object({ bankName: z.string(), accountName: z.string(), accountNumber: z.string() }).parse(result.bankDetails);
}

async function loadReviews(): Promise<AdminReview[]> {
  const response = await fetch("/api/admin/reviews", { headers: { Accept: "application/json" } });
  const result = await readJson(response);
  if (!response.ok || typeof result !== "object" || result === null || !("reviews" in result)) throw new Error(responseError(result, "Reviews could not be loaded."));
  return z.array(z.object({ id: z.string(), productId: z.string(), productName: z.string(), customerName: z.string(), rating: z.number(), comment: z.string(), status: z.enum(["pending", "approved"]), createdAt: z.string() })).parse(result.reviews);
}

async function loadFeaturedIds(): Promise<string[]> {
  const response = await fetch("/api/admin/featured", { headers: { Accept: "application/json" } });
  const result = await readJson(response);
  if (!response.ok || typeof result !== "object" || result === null || !("productIds" in result)) throw new Error(responseError(result, "Featured products could not be loaded."));
  return z.array(z.string()).parse(result.productIds);
}

function isUploadSignature(value: unknown): value is UploadSignature {
  if (typeof value !== "object" || value === null) return false;
  return "cloudName" in value && typeof value.cloudName === "string"
    && "apiKey" in value && typeof value.apiKey === "string"
    && "timestamp" in value && typeof value.timestamp === "string"
    && "folder" in value && typeof value.folder === "string"
    && "publicId" in value && typeof value.publicId === "string"
    && "signature" in value && typeof value.signature === "string";
}

async function uploadToCloudinary(file: File, productId: string) {
  const signatureResponse = await fetch("/api/admin/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) });
  const signatureData = await readJson(signatureResponse);
  if (!signatureResponse.ok || !isUploadSignature(signatureData)) throw new Error(responseError(signatureData, "Image upload could not be prepared."));
  const form = new FormData();
  form.set("file", file);
  form.set("api_key", signatureData.apiKey);
  form.set("timestamp", signatureData.timestamp);
  form.set("folder", signatureData.folder);
  form.set("public_id", signatureData.publicId);
  form.set("signature", signatureData.signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signatureData.cloudName)}/image/upload`, { method: "POST", body: form });
  const result = await readJson(response);
  if (!response.ok || typeof result !== "object" || result === null || !("secure_url" in result) || typeof result.secure_url !== "string" || !("public_id" in result) || typeof result.public_id !== "string") throw new Error("Cloudinary could not upload the product image.");
  return { url: result.secure_url, publicId: result.public_id };
}

function AdminPage() {
  useProductCatalog();
  const updateProductCatalog = useUpdateProductCatalog();
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [bankDetails, setBankDetails] = useState<BankAccountDetails>({ bankName: "", accountName: "", accountNumber: "" });
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [updatingReviewId, setUpdatingReviewId] = useState<string | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingBankDetails, setSavingBankDetails] = useState(false);
  const [savingFeatured, setSavingFeatured] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteConfirmation | null>(null);
  const [activeSection, setActiveSection] = useState<"products" | "checkout" | "reviews" | "featured">("products");
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin", { headers: { Accept: "application/json" } }).then(async (response) => {
      const result = await readJson(response);
      if (typeof result !== "object" || result === null) throw new Error("Admin login could not be checked.");
      setConfigured("configured" in result && result.configured === true);
      const isAuthenticated = "authenticated" in result && result.authenticated === true;
      setAuthenticated(isAuthenticated);
      if (isAuthenticated) {
        setLoadingProducts(true);
        setLoadingReviews(true);
        const [loadedProducts, loadedBankDetails, loadedReviews, loadedFeaturedIds] = await Promise.all([loadProducts(), loadBankDetails(), loadReviews(), loadFeaturedIds()]);
        setProducts(loadedProducts);
        setBankDetails(loadedBankDetails);
        setReviews(loadedReviews);
        setFeaturedIds(loadedFeaturedIds.length > 0 ? loadedFeaturedIds : loadedProducts.slice(0, 5).map((product) => product.id));
      }
    }).catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Admin login could not be checked.")).finally(() => {
      setCheckingSession(false);
      setLoadingProducts(false);
      setLoadingReviews(false);
    });
  }, []);

  const filteredProducts = useMemo(() => products.filter((product) => `${product.name} ${product.category} ${product.subcategory ?? ""}`.toLowerCase().includes(search.toLowerCase())), [products, search]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const result = await readJson(response);
      if (!response.ok) throw new Error(responseError(result, "Could not sign in."));
      setAuthenticated(true);
      setPassword("");
      setLoadingProducts(true);
      setLoadingReviews(true);
      const [loadedProducts, loadedBankDetails, loadedReviews, loadedFeaturedIds] = await Promise.all([loadProducts(), loadBankDetails(), loadReviews(), loadFeaturedIds()]);
      setProducts(loadedProducts);
      setBankDetails(loadedBankDetails);
      setReviews(loadedReviews);
      setFeaturedIds(loadedFeaturedIds.length > 0 ? loadedFeaturedIds : loadedProducts.slice(0, 5).map((product) => product.id));
      toast.success("Signed in to store admin");
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Could not sign in.");
    } finally {
      setSaving(false);
      setLoadingProducts(false);
      setLoadingReviews(false);
    }
  }

  async function saveBankDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingBankDetails(true);
    setError("");
    try {
      const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bankDetails) });
      const result = await readJson(response);
      if (!response.ok || typeof result !== "object" || result === null || !("bankDetails" in result)) throw new Error(responseError(result, "Bank details could not be saved."));
      setBankDetails(z.object({ bankName: z.string(), accountName: z.string(), accountNumber: z.string() }).parse(result.bankDetails));
      toast.success("Checkout bank details updated");
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Bank details could not be saved.";
      setError(message);
      toast.error(message);
    } finally {
      setSavingBankDetails(false);
    }
  }

  async function saveFeaturedProducts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (featuredIds.length === 0) { setError("Choose at least one featured product."); return; }
    setSavingFeatured(true);
    setError("");
    try {
      const response = await fetch("/api/admin/featured", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productIds: featuredIds }) });
      const result = await readJson(response);
      if (!response.ok || typeof result !== "object" || result === null || !("productIds" in result)) throw new Error(responseError(result, "Featured products could not be saved."));
      setFeaturedIds(z.array(z.string()).parse(result.productIds));
      toast.success("Featured card updated");
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Featured products could not be saved.";
      setError(message);
      toast.error(message);
    } finally {
      setSavingFeatured(false);
    }
  }

  async function signOut() {
    await fetch("/api/admin", { method: "DELETE" }).catch((signOutError: unknown) => console.error("Admin sign out failed.", signOutError));
    setAuthenticated(false);
    setProducts([]);
  }

  async function moderateReview(review: AdminReview, action: "approve" | "hide" | "delete") {
    setUpdatingReviewId(review.id);
    try {
      const response = action === "delete"
        ? await fetch("/api/admin/reviews", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: review.id }) })
        : await fetch("/api/admin/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: review.id, status: action === "approve" ? "approved" : "pending" }) });
      const result = await readJson(response);
      if (!response.ok) throw new Error(responseError(result, "Review could not be updated."));
      setReviews((current) => action === "delete" ? current.filter((item) => item.id !== review.id) : current.map((item) => item.id === review.id ? { ...item, status: action === "approve" ? "approved" : "pending" } : item));
      if (action === "delete") setDeleteConfirmation(null);
      toast.success(action === "delete" ? "Review removed" : action === "approve" ? "Review approved" : "Review hidden");
    } catch (moderationError) {
      const message = moderationError instanceof Error ? moderationError.message : "Review could not be updated.";
      setError(message);
      toast.error(message);
    } finally {
      setUpdatingReviewId(null);
    }
  }

  async function saveProduct(product: Product, imageFiles: File[], existingImages: ProductImage[]) {
    setSaving(true);
    setError("");
    try {
      const uploadedImages = await Promise.all(imageFiles.map((file) => uploadToCloudinary(file, product.id)));
      const images = [...existingImages, ...uploadedImages];
      const savedProduct = { ...product, image: images[0]?.url ?? product.image, imagePublicId: images[0]?.publicId, images };
      const response = await fetch("/api/admin/products", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(savedProduct) });
      const result = await readJson(response);
      if (!response.ok) throw new Error(responseError(result, "Product could not be saved."));
      const loadedProducts = await loadProducts();
      setProducts(loadedProducts);
      updateProductCatalog(loadedProducts);
      setEditing(null);
      setAdding(false);
      toast.success(`${product.name} saved`);
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Product could not be saved.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product: Product) {
    setRemovingId(product.id);
    setError("");
    try {
      const response = await fetch("/api/admin/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: product.id }) });
      const result = await readJson(response);
      if (!response.ok) throw new Error(responseError(result, "Product could not be removed."));
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setFeaturedIds((current) => current.filter((id) => id !== product.id));
      updateProductCatalog((current) => current.filter((item) => item.id !== product.id));
      setDeleteConfirmation(null);
      toast.success(`${product.name} removed`);
    } catch (removeError) {
      const message = removeError instanceof Error ? removeError.message : "Product could not be removed.";
      setError(message);
      toast.error(message);
    } finally {
      setRemovingId(null);
    }
  }

  function confirmDelete() {
    if (!deleteConfirmation) return;
    if (deleteConfirmation.kind === "product") {
      void removeProduct(deleteConfirmation.product);
      return;
    }
    void moderateReview(deleteConfirmation.review, "delete");
  }

  const deleteInProgress = deleteConfirmation?.kind === "product"
    ? removingId === deleteConfirmation.product.id
    : deleteConfirmation?.kind === "review" && updatingReviewId === deleteConfirmation.review.id;

  if (checkingSession) return <main className="admin-state"><LoaderCircle className="admin-spinner" size={24} /><span>Checking secure sign-in…</span></main>;
  if (!configured) return <main className="admin-state"><ShieldCheck size={30} /><h1>Admin setup needed</h1><p>Add the database, Cloudinary, and admin environment variables in your project settings before using this page.</p><a href="/">Return to store</a></main>;
  if (!authenticated) return <main className="admin-login-wrap">
    <div className="admin-liquid-shapes" aria-hidden="true"><span /><span /><span /><span /></div>
    <form className="admin-login" onSubmit={signIn}>
      <div className="admin-login-brand"><BrandLogo /><span>ADMIN</span></div>
      <h1>Hi, welcome back!</h1>
      <p className="admin-muted">Sign in to manage your store.</p>
      <label htmlFor="admin-password">Admin password</label>
      <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
      {error && <p className="admin-form-error" role="alert">{error}</p>}
      <Button className="admin-primary-button" disabled={saving}>{saving && <LoaderCircle size={16} className="admin-spinner" />}Sign in</Button>
      <a className="admin-store-link" href="/">Return to store</a>
    </form>
  </main>;

  return <main className="admin-page">
    <div className="admin-topbar"><a href="/" className="admin-wordmark"><BrandLogo /><span>ADMIN</span></a><div className="admin-nav-actions"><button type="button" className="admin-menu-toggle" aria-label={menuOpen ? "Close admin menu" : "Open admin menu"} aria-expanded={menuOpen} aria-controls="admin-nav-menu" onClick={() => setMenuOpen((open) => !open)}><span className="admin-hamburger" aria-hidden="true"><i /><i /><i /></span></button>{menuOpen && <nav id="admin-nav-menu" className="admin-nav-dropdown" aria-label="Admin navigation"><button type="button" className={activeSection === "products" ? "is-active" : ""} aria-current={activeSection === "products" ? "page" : undefined} onClick={() => { setActiveSection("products"); setAdding(false); setEditing(null); setMenuOpen(false); }}>Products</button><button type="button" className={activeSection === "featured" ? "is-active" : ""} aria-current={activeSection === "featured" ? "page" : undefined} onClick={() => { setActiveSection("featured"); setAdding(false); setEditing(null); setMenuOpen(false); }}>Featured card</button><button type="button" className={activeSection === "checkout" ? "is-active" : ""} aria-current={activeSection === "checkout" ? "page" : undefined} onClick={() => { setActiveSection("checkout"); setAdding(false); setEditing(null); setMenuOpen(false); }}>Checkout bank details</button><button type="button" className={activeSection === "reviews" ? "is-active" : ""} aria-current={activeSection === "reviews" ? "page" : undefined} onClick={() => { setActiveSection("reviews"); setAdding(false); setEditing(null); setMenuOpen(false); }}>Reviews{reviews.some((review) => review.status === "pending") ? ` (${reviews.filter((review) => review.status === "pending").length})` : ""}</button><button type="button" className="admin-nav-signout" onClick={() => { setMenuOpen(false); void signOut(); }}><LogOut size={15} />Sign out</button></nav>}</div></div>
    <section className="admin-welcome"><div><p className="admin-eyebrow">STORE MANAGEMENT</p><h1>{activeSection === "products" ? "Products" : activeSection === "checkout" ? "Checkout settings" : activeSection === "reviews" ? "Customer reviews" : "Featured card"}</h1><p className="admin-muted">{activeSection === "products" ? "Manage your catalog and product photos." : activeSection === "checkout" ? "Update the bank account shown to customers." : activeSection === "reviews" ? "Approve reviews before they appear on product pages." : "Choose which products rotate in the home page hero."}</p></div>{activeSection === "products" && <Button className="admin-primary-button" onClick={() => { setAdding(true); setEditing(null); setError(""); }}><PackagePlus size={17} />Add product</Button>}</section>
    {error && <p className="admin-banner-error" role="alert">{error}</p>}
    <div className="admin-layout">
      <div className="admin-section-content">
        {activeSection === "products" ? <section className="admin-products-panel"><div className="admin-products-heading"><h2>Products</h2><label className="admin-search"><Search size={17} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" aria-label="Search products" /></label></div>
          {loadingProducts ? <div className="admin-list-state"><LoaderCircle size={21} className="admin-spinner" />Loading products…</div> : filteredProducts.length === 0 ? <div className="admin-list-state">{search ? "No matching products." : "Your catalog is empty. Add a product to get started."}</div> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Price</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filteredProducts.map((product) => <tr key={product.id}><td data-label="Product"><div className="admin-product-cell"><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.id}</small></span></div></td><td data-label="Price">{formatPrice(product.price)}</td><td data-label="Actions"><div className="admin-row-actions"><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${product.name}`} onClick={() => { setEditing(product); setAdding(false); setError(""); }}><Pencil size={16} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${product.name}`} disabled={removingId === product.id} onClick={() => setDeleteConfirmation({ kind: "product", product })}>{removingId === product.id ? <LoaderCircle size={16} className="admin-spinner" /> : <Trash2 size={16} />}</Button></div></td></tr>)}</tbody></table></div>}
        </section> : activeSection === "checkout" ? <section className="admin-payment-panel">
          <div><p className="admin-eyebrow">CHECKOUT</p><h2>Bank account details</h2><p className="admin-muted">These details appear at checkout and on customer invoices.</p></div>
          <form className="admin-bank-form" onSubmit={saveBankDetails}>
            <label>Bank<input required maxLength={80} value={bankDetails.bankName} onChange={(event) => setBankDetails({ ...bankDetails, bankName: event.target.value })} /></label>
            <label>Account name<input required maxLength={120} value={bankDetails.accountName} onChange={(event) => setBankDetails({ ...bankDetails, accountName: event.target.value })} /></label>
            <label>Account number<input required maxLength={30} inputMode="numeric" value={bankDetails.accountNumber} onChange={(event) => setBankDetails({ ...bankDetails, accountNumber: event.target.value })} /></label>
            <Button className="admin-primary-button" disabled={savingBankDetails}>{savingBankDetails && <LoaderCircle size={16} className="admin-spinner" />}Save bank details</Button>
          </form>
        </section> : activeSection === "reviews" ? <section className="admin-reviews-panel">
          {loadingReviews ? <div className="admin-list-state"><LoaderCircle size={21} className="admin-spinner" />Loading reviews…</div> : reviews.length === 0 ? <div className="admin-list-state">No customer reviews have been submitted yet.</div> : <div className="admin-review-list">{reviews.map((review) => <article className="admin-review-card" key={review.id}><div className="admin-review-heading"><div><strong>{review.customerName}</strong><span>{review.productName} · {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)} · {review.rating}/5</span></div><span className={`admin-review-status ${review.status}`}>{review.status === "pending" ? "Pending" : "Approved"}</span></div><p>{review.comment}</p><div className="admin-review-actions">{review.status === "pending" ? <Button type="button" className="admin-primary-button" disabled={updatingReviewId === review.id} onClick={() => moderateReview(review, "approve")}>{updatingReviewId === review.id ? <LoaderCircle className="admin-spinner" size={15} /> : <Check size={15} />}Approve</Button> : <Button type="button" variant="outline" disabled={updatingReviewId === review.id} onClick={() => moderateReview(review, "hide")}>Hide review</Button>}<Button type="button" variant="outline" className="admin-review-delete" disabled={updatingReviewId === review.id} onClick={() => setDeleteConfirmation({ kind: "review", review })}>{updatingReviewId === review.id ? <LoaderCircle size={15} className="admin-spinner" /> : <Trash2 size={15} />}Remove</Button></div></article>)}</div>}
        </section> : <section className="admin-featured-panel"><div><p className="admin-eyebrow">HOME PAGE</p><h2>Featured card products</h2><p className="admin-muted">Choose up to 20 products for the rotating hero. A previous price marks a sale; set a product tag such as “Limited time” to display a special campaign label.</p></div><form onSubmit={saveFeaturedProducts}><div className="admin-featured-choices">{products.map((product) => { const selected = featuredIds.includes(product.id); return <div className="admin-featured-choice" key={product.id}><input id={`featured-${product.id}`} type="checkbox" aria-label={`Show ${product.name} in the featured card`} checked={selected} disabled={!selected && featuredIds.length >= 20} onChange={(event) => setFeaturedIds((current) => event.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} /><img src={product.image} alt="" /><span><label htmlFor={`featured-${product.id}`}>{product.name}</label><small>{product.originalPrice && product.originalPrice > product.price ? "On sale" : product.tag || "Featured"}</small></span></div>; })}</div><Button className="admin-primary-button" disabled={savingFeatured || featuredIds.length === 0}>{savingFeatured && <LoaderCircle size={16} className="admin-spinner" />}Save featured card</Button></form></section>}
      </div>
    </div>
    {(adding || editing) && activeSection === "products" && <AdminProductEditor key={editing?.id ?? "new-product"} product={editing} saving={saving} onCancel={() => { setAdding(false); setEditing(null); setError(""); }} onSave={saveProduct} />}
    <AlertDialog open={deleteConfirmation !== null} onOpenChange={(open) => { if (!open && !deleteInProgress) setDeleteConfirmation(null); }}>
      <AlertDialogContent className="admin-delete-dialog">
        <AlertDialogHeader className="admin-delete-dialog-header">
          <span className="admin-delete-icon"><Trash2 size={18} aria-hidden="true" /></span>
          <AlertDialogTitle className="admin-delete-title">{deleteConfirmation?.kind === "product" ? "Delete this product?" : "Delete this review?"}</AlertDialogTitle>
          <AlertDialogDescription className="admin-delete-description">{deleteConfirmation?.kind === "product" ? `“${deleteConfirmation.product.name}” will be removed from your catalog. This action cannot be undone.` : "This customer review will be permanently removed. This action cannot be undone."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="admin-delete-dialog-actions">
          <Button type="button" variant="outline" className="admin-delete-cancel" disabled={deleteInProgress} onClick={() => setDeleteConfirmation(null)}>Cancel</Button>
          <Button type="button" className="admin-delete-confirm" disabled={deleteInProgress} onClick={confirmDelete}>{deleteInProgress && <LoaderCircle size={15} className="admin-spinner" />}<Trash2 size={15} />Delete</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </main>;
}

function AdminProductEditor({ product, saving, onCancel, onSave }: { product: Product | null; saving: boolean; onCancel: () => void; onSave: (product: Product, images: File[], existingImages: ProductImage[]) => Promise<void> }) {
  const [draft, setDraft] = useState(() => draftFromProduct(product));
  const [existingImages, setExistingImages] = useState<ProductImage[]>(() => product?.images?.length ? product.images : product ? [{ url: product.image, ...(product.imagePublicId ? { publicId: product.imagePublicId } : {}) }] : []);
  const [imageFiles, setImageFiles] = useState<{ file: File; preview: string }[]>([]);
  const [formError, setFormError] = useState("");
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    const urls = previewUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function updateDraft(field: keyof ProductDraft, value: string) {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && !product) next.id = slugify(value);
      return next;
    });
  }

  function onChooseImages(fileList: FileList | null) {
    setFormError("");
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;
    if (files.some((file) => !imageTypes.includes(file.type))) { setFormError("Choose JPEG, PNG, or WebP images."); return; }
    if (files.some((file) => file.size > MAX_IMAGE_BYTES)) { setFormError("Each product photo must be 4 MB or smaller."); return; }
    if (existingImages.length + imageFiles.length + files.length > 8) { setFormError("A product can have up to 8 photos."); return; }
    const selected = files.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { file, preview };
    });
    setImageFiles((current) => [...current, ...selected]);
  }

  function removePhoto(index: number) {
    if (index < existingImages.length) {
      setExistingImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
      return;
    }
    const fileIndex = index - existingImages.length;
    const removed = imageFiles[fileIndex];
    if (removed) {
      URL.revokeObjectURL(removed.preview);
      previewUrls.current.delete(removed.preview);
      setImageFiles((current) => current.filter((_, itemIndex) => itemIndex !== fileIndex));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = Number(draft.price);
    const originalPrice = draft.originalPrice ? Number(draft.originalPrice) : undefined;
    if (!draft.id || !Number.isInteger(price) || price < 0 || (draft.originalPrice && (!Number.isInteger(originalPrice) || (originalPrice ?? 0) < 0))) { setFormError("Enter a product name and valid whole-number prices."); return; }
    if (existingImages.length + imageFiles.length === 0) { setFormError("Add at least one product photo to continue."); return; }
    if (!product && draft.id && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.id)) { setFormError("Product name must contain letters or numbers."); return; }
    const next: Product = { id: draft.id, name: draft.name.trim(), category: draft.category, ...(draft.subcategory ? { subcategory: draft.subcategory } : {}), price, ...(originalPrice !== undefined ? { originalPrice } : {}), image: existingImages[0]?.url ?? "", ...(existingImages[0]?.publicId ? { imagePublicId: existingImages[0].publicId } : {}), images: existingImages, tag: draft.tag.trim(), rating: draft.rating, description: draft.description.trim(), features: draft.features.split("\n").map((item) => item.trim()).filter(Boolean), colors: draft.colors.split(",").map((item) => item.trim()).filter(Boolean) };
    await onSave(next, imageFiles.map(({ file }) => file), existingImages);
  }

  const selectedGroup = categoryGroups.find((group) => group.label === draft.category);
  const photoPreviews = [...existingImages.map((image) => image.url), ...imageFiles.map(({ preview }) => preview)];
  return <div className="admin-modal-backdrop"><section className="admin-editor" role="dialog" aria-modal="true" aria-labelledby="admin-editor-title"><header className="admin-editor-heading"><div><p className="admin-eyebrow">{product ? "EDIT PRODUCT" : "NEW LISTING"}</p><h2 id="admin-editor-title">{product ? "Update product" : "Add product"}</h2></div><Button type="button" variant="ghost" size="icon" aria-label="Close product editor" onClick={onCancel}><X size={19} /></Button></header>
    <form onSubmit={submit}><div className="admin-editor-grid"><div className="admin-image-upload"><input id="admin-product-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { onChooseImages(event.target.files); event.currentTarget.value = ""; }} /><label className="admin-upload-action" htmlFor="admin-product-photos"><CloudUpload size={15} /> Add photos</label>{photoPreviews.length > 0 ? <div className="admin-photo-grid">{photoPreviews.map((src, index) => <figure key={`${src}-${index}`}><img src={src} alt={`${draft.name || "Product"}, view ${index + 1}`} /><button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => removePhoto(index)}><X size={14} /></button></figure>)}</div> : <div className="admin-upload-placeholder"><CloudUpload size={25} /><span>Select product photos</span><small>You can choose several at once · 4 MB max each</small></div>}<small className="admin-photo-count">{photoPreviews.length} of 8 photos · the first photo is the main image</small></div>
      <div className="admin-editor-fields"><label>Product name<input required maxLength={160} value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} /></label><label>Product ID<input required readOnly value={draft.id} /></label><div className="admin-field-row"><label>Category<select value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value, subcategory: "" }))}>{categoryGroups.map((group) => <option key={group.label}>{group.label}</option>)}</select></label><label>Subcategory<select value={draft.subcategory} onChange={(event) => updateDraft("subcategory", event.target.value)}><option value="">Choose one</option>{selectedGroup?.subcategories.map((subcategory) => <option key={subcategory}>{subcategory}</option>)}</select></label></div><div className="admin-field-row"><label>Price (₦)<input required type="number" min="0" step="1" value={draft.price} onChange={(event) => updateDraft("price", event.target.value)} /></label><label>Previous price (₦)<input type="number" min="0" step="1" value={draft.originalPrice} onChange={(event) => updateDraft("originalPrice", event.target.value)} /></label></div><div className="admin-field-row"><label>Tag<input maxLength={40} value={draft.tag} onChange={(event) => updateDraft("tag", event.target.value)} placeholder="Bestseller" /></label><label>Rating<input required pattern="[0-5](\.[0-9])?" value={draft.rating} onChange={(event) => updateDraft("rating", event.target.value)} /></label></div></div></div>
      <label className="admin-editor-description">Description<textarea maxLength={3000} rows={3} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} /></label><div className="admin-field-row"><label>Features <small>One per line</small><textarea rows={4} value={draft.features} onChange={(event) => updateDraft("features", event.target.value)} /></label><label>Colours <small>Separate with commas · up to 12</small><textarea rows={4} value={draft.colors} onChange={(event) => updateDraft("colors", event.target.value)} /></label></div>
      {formError && <p className="admin-form-error" role="alert">{formError}</p>}<footer className="admin-editor-actions"><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button><Button className="admin-primary-button" disabled={saving}>{saving && <LoaderCircle size={16} className="admin-spinner" />}{product ? "Save changes" : "Add product"}</Button></footer>
    </form></section></div>;
}
