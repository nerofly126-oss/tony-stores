# TONY STORES

Blue-and-white gadget and accessories storefront with product search, category filters, sorting, product details, and a shared shopping cart. All prices use Nigerian naira (NGN).

## Run locally

Install Node.js, then open a terminal in this folder:

```sh
npm install
npm run setup:python
npm run dev
```

The Python setup installs ReportLab in a local `.venv`. The dev command starts both the Vite app and the local Python invoice endpoint.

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
- Persistent browser cart and checkout progress
- Python-generated bank transfer invoice PDFs

## Checkout

This is a sample storefront. Cart items persist in this browser. Checkout form progress lasts for the current tab session; customers can opt in to remember name, phone, and delivery address on the device. Bank transfers are still checked manually by the store; clicking the transfer action does not verify or record a payment.

Repository metadata, installed dependencies, caches, private platform metadata, and generated build output are excluded.
