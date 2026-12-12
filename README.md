# TONY STORES

Blue-and-white gadget and accessories storefront with product search, category filters, sorting, product details, and a shared shopping cart. All prices use Nigerian naira (NGN).

## Run locally

Install Node.js, then open a terminal in this folder:

```sh
npm install
npm run dev
```

Open the local address printed in the terminal.

## Checks

```sh
npm run lint
npm test -- --maxWorkers=2
```

## Included

- Complete React, TanStack Start, TypeScript, and Tailwind source
- Product photos hosted in Cloudinary and referenced by the catalog
- Dependency lockfile and configuration
- Persistent browser cart and checkout progress
- Server-generated bank transfer invoice PDFs

## Checkout

This is a sample storefront. Cart items persist in this browser. Checkout form progress lasts for the current tab session; customers can opt in to remember name, phone, and delivery address on the device. Bank transfers are still checked manually by the store; clicking the transfer action does not verify or record a payment.

Repository metadata, installed dependencies, caches, private platform metadata, and generated build output are excluded.
# TONY STORES

Storefront and custom admin for the TONY STORES catalog.

## Product admin setup

The `/admin` page stores product records in Neon Postgres and product images in Cloudinary. Create both services under accounts you control, then add these server-only environment variables in Vercel and in `.env` for local development:

- `DATABASE_URL`: Neon Postgres connection string. Use the pooled connection string for Vercel.
- `ADMIN_PASSWORD`: a long, unique password for the admin page.
- `ADMIN_SESSION_SECRET`: a random secret with at least 32 characters.
- `CLOUDINARY_URL` or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`: Cloudinary API credentials. Use one format; keep the URL or secret server-side.

The first authenticated catalog request creates the product table and seeds the four sample products when the table is empty. Admin image uploads are signed by the app server and sent directly from the browser to Cloudinary. Supported images are JPEG, PNG, and WebP up to 4 MB.

Locally, copy `.env.example` to `.env` and replace every placeholder. On Vercel, add the same variables to the Production environment and redeploy. Do not commit `.env` or paste API secrets into storefront code.

Neon and Cloudinary have free plans with usage caps. Monitor their dashboards, especially Cloudinary image bandwidth. The storefront falls back to the sample catalog if the database is not configured or temporarily unavailable; the admin requires a working database and Cloudinary configuration.
