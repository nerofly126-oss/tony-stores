import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode } from "react";
import { CartProvider } from "@/lib/cart";
import { StoreShell } from "@/components/store-shell";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { NotificationsProvider } from "@/lib/notifications";
import { ProductCatalogProvider } from "@/lib/product-catalog";
import { WishlistProvider } from "@/lib/wishlist";
import { BrandLogo } from "@/components/brand-logo";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <main className="not-found-page">
      <div className="not-found-content">
        <Link to="/" className="not-found-brand" aria-label="TONY STORES home"><BrandLogo /></Link>
        <p className="not-found-code">404</p>
        <h1>Page not found</h1>
        <p className="not-found-copy">We couldn’t find that page. It may have moved or the address may be incorrect.</p>
        <Link to="/" className="not-found-home">Back to the store</Link>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <main className="not-found-page">
      <section className="not-found-content">
        <Link to="/" className="not-found-brand" aria-label="TONY STORES home"><BrandLogo /></Link>
        <p className="not-found-code" aria-hidden="true">!</p>
        <h1>This page couldn’t load</h1>
        <p className="not-found-copy">Something went wrong while opening this page. Try again or return to the store.</p>
        <div className="not-found-actions">
          <Button
            onClick={() => {
              router.invalidate().catch(console.error);
              reset();
            }}
            className="not-found-home"
          >
            Try again
          </Button>
          <Link to="/" className="not-found-home not-found-home-secondary">Back to the store</Link>
        </div>
      </section>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "TONY STORES" },
      { name: "description", content: "Shop phones, PCs, gadgets and everyday tech accessories at TONY STORES." },
      { property: "og:title", content: "TONY STORES" },
      { property: "og:description", content: "Shop phones, PCs, gadgets and everyday tech accessories at TONY STORES." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/tony-stores-symbol.svg", type: "image/svg+xml" },
      { rel: "shortcut icon", href: "/tony-stores-symbol.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <ProductCatalogProvider><CartProvider><WishlistProvider><NotificationsProvider><StoreShell><Outlet /></StoreShell></NotificationsProvider><Toaster position="top-right" theme="light" /></WishlistProvider></CartProvider></ProductCatalogProvider>
    </QueryClientProvider>
  );
}
