import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type WishlistContextValue = {
  ids: string[];
  ready: boolean;
  count: number;
  isSaved: (productId: string) => boolean;
  toggle: (productId: string) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);
const WISHLIST_STORAGE_KEY = "tony-stores-wishlist-v1";

function readWishlist(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((value: unknown): value is string => typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)))];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setIds(readWishlist());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Wishlist still works for the current visit if browser storage is unavailable.
    }
  }, [ids, ready]);

  function toggle(productId: string) {
    setIds((current) => {
      return current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId];
    });
  }

  return <WishlistContext.Provider value={{ ids, ready, count: ids.length, isSaved: (productId) => ids.includes(productId), toggle, remove: (productId) => setIds((current) => current.filter((id) => id !== productId)), clear: () => setIds([]) }}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const wishlist = useContext(WishlistContext);
  if (!wishlist) throw new Error("Wishlist must be used inside WishlistProvider");
  return wishlist;
}
