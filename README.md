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
- Product photos in `public/assets`, with asset pointers updated to use local files
- Dependency lockfile and configuration
- Cart and pricing tests

## Checkout

This is a sample storefront. The cart stays in memory and resets on page reload. Checkout and payments are intentionally unconnected. The Shopify-ready boundary is in `src/lib/checkout.ts`; no live orders or payments are processed.

Repository metadata, installed dependencies, caches, private platform metadata, and generated build output are excluded.
