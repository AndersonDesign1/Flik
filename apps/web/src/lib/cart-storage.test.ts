import { describe, expect, test } from "bun:test";
import type { CartItem } from "./cart-storage";
import {
  CART_STORAGE_KEY,
  changeCart,
  priceCart,
  readCart,
  withItem,
  withoutItem,
} from "./cart-storage";

function item(id: string, price = 10): CartItem {
  return { id, name: id, price, seller: "Store" };
}

function memoryStorage() {
  const saved = new Map<string, string>();
  return {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => {
      saved.set(key, value);
    },
  };
}

describe("two tabs, one cart", () => {
  test("adding in both keeps both", () => {
    const storage = memoryStorage();
    changeCart(storage, [], (items) => withItem(items, item("a")));
    // The second tab still shows an empty cart.
    const second = changeCart(storage, [], (items) =>
      withItem(items, item("b"))
    );
    expect(second.map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  test("a removed product doesn't come back from the other tab", () => {
    const storage = memoryStorage();
    const both = [item("a"), item("b")];
    changeCart(storage, [], () => both);
    changeCart(storage, both, (items) => withoutItem(items, "a"));
    changeCart(storage, both, (items) => withItem(items, item("c")));
    expect(readCart(storage)?.map((entry) => entry.id)).toEqual(["b", "c"]);
  });

  test("the same product goes in once", () => {
    expect(withItem([item("a")], item("a"))).toHaveLength(1);
  });

  test("a broken saved cart is empty, and blocked storage uses this tab", () => {
    const storage = memoryStorage();
    storage.setItem(CART_STORAGE_KEY, "{oops");
    expect(readCart(storage)).toEqual([]);
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(
      changeCart(blocked, [item("a")], (items) => withItem(items, item("b")))
    ).toHaveLength(2);
  });
});

describe("priceCart", () => {
  test("today's price replaces the saved one", () => {
    const cart = priceCart([item("a", 10)], [{ price: 19.99, productId: "a" }]);
    expect(cart).toMatchObject({ amountMinor: 1999, totalPrice: 19.99 });
  });

  test("a product no longer for sale is marked and not counted", () => {
    const cart = priceCart(
      [item("a"), item("b")],
      [{ price: 0.29, productId: "a" }]
    );
    expect(cart.amountMinor).toBe(29);
    expect(cart.items.map((entry) => entry.available)).toEqual([true, false]);
  });
});
