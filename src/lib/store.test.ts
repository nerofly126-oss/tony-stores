import { describe, expect, it } from "vitest";
import { cartTotal, updateQuantity } from "./cart";
import { filterProducts, formatPrice } from "./catalog";
import { prepareCheckout } from "./checkout";

describe("storefront rules", () => {
  it("formats store prices in Nigerian naira", () => { expect(formatPrice(89500)).toBe("₦89,500"); });
  it("totals quantities using catalog prices", () => { expect(cartTotal([{ productId: "studio-wireless", quantity: 2, variant: "Midnight" }, { productId: "air-buds", quantity: 1, variant: "Cloud" }])).toBe(224900); });
  it("updates and removes cart lines", () => { const items = [{ productId: "studio-wireless", quantity: 1, variant: "Midnight" }]; expect(updateQuantity(items, "studio-wireless", "Midnight", 3)[0]?.quantity).toBe(3); expect(updateQuantity(items, "studio-wireless", "Midnight", 0)).toEqual([]); });
  it("filters products by category and search", () => { expect(filterProducts("Wearables", "", "featured").map((product) => product.id)).toEqual(["minimal-watch"]); expect(filterProducts("All products", "buds", "featured").map((product) => product.id)).toEqual(["air-buds"]); });
  it("does not open checkout before Shopify is connected", () => { expect(prepareCheckout([{ productId: "air-buds", quantity: 1, variant: "Cloud" }]).status).toBe("not-connected"); });
});