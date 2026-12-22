"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CartItem } from "@/lib/cart-storage";
import {
  CART_STORAGE_KEY,
  changeCart,
  parseCart,
  readCart,
  withItem,
  withoutItem,
} from "@/lib/cart-storage";

interface CartContextType {
  addItem: (item: CartItem) => void;
  clearCart: () => void;
  isInCart: (id: string) => boolean;
  items: CartItem[];
  removeItem: (id: string) => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const shown = useRef<CartItem[]>([]);

  const show = useCallback((next: CartItem[]) => {
    shown.current = next;
    setItems(next);
  }, []);

  // Saved so the cart survives logging in and the trip to Bachs checkout, and
  // followed so a change in one tab shows in the others.
  useEffect(() => {
    show(readCart(localStorage) ?? []);
    const onStorage = (event: StorageEvent) => {
      // A null key means everything was cleared.
      if (event.key === CART_STORAGE_KEY || event.key === null) {
        show(parseCart(event.newValue));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [show]);

  const change = useCallback(
    (update: (current: CartItem[]) => CartItem[]) => {
      show(changeCart(localStorage, shown.current, update));
    },
    [show]
  );

  const addItem = useCallback(
    (item: CartItem) => change((current) => withItem(current, item)),
    [change]
  );

  const removeItem = useCallback(
    (id: string) => change((current) => withoutItem(current, id)),
    [change]
  );

  const clearCart = useCallback(() => change(() => []), [change]);

  const isInCart = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items]
  );

  const totalItems = useMemo(() => items.length, [items]);
  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.price, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      clearCart,
      isInCart,
      totalItems,
      totalPrice,
    }),
    [items, addItem, removeItem, clearCart, isInCart, totalItems, totalPrice]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
