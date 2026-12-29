import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [loading, loaded] = useState(Boolean(user));
  const lock = useRef(false),
    generation = useRef(0);
  const [pending, setPending] = useState(false);
  const [failed, fail] = useState(false);
  const [cart, setCart] = useState({ items: [] });

  const refreshCart = useCallback(async () => {
    const id = ++generation.current;
    if (!user) {
      setCart({ items: [] });
      return;
    }
    try {
      const { data } = await api.get("/cart");
      if (id === generation.current) {
        setCart(data.cart);
        fail(false);
      }
    } catch {
      if (id === generation.current) fail(true);
    } finally {
      if (id === generation.current) loaded(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = async (productId, size, quantity = 1) => {
    const { data } = await api.post("/cart/items", { productId, size, quantity });
    setCart(data.cart);
  };

  const applyCoupon = async (code) => {
    const { data } = await api.put("/cart/coupon", { code });
    setCart(data.cart);
  };
  async function changeLine(id, quantity, extra = {}) {
    if (lock.current) return;
    lock.current = true;
    generation.current++;
    loaded(false);
    setPending(true);
    const snapshot = cart;
    const items = snapshot.items.flatMap((i) =>
      i._id !== id ? [i] : quantity ? [{ ...i, quantity, size: extra.size ?? i.size }] : [],
    );
    // Leave the amount server-quoted until any coupon and price changes have been checked.
    setCart({ ...snapshot, items });
    try {
      const { data } =
        quantity === undefined
          ? await api.delete("/cart/items/" + id)
          : await api.put("/cart/items/" + id, { quantity, ...extra });
      setCart(data.cart);
    } catch (error) {
      setCart(snapshot);
      throw error;
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  const updateItem = changeLine;
  const removeItem = (id) => changeLine(id);
  const itemCount = cart.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;
  const total = cart.total || 0;

  return (
    <CartContext.Provider
      value={{
        loading,
        pending,
        failed,
        applyCoupon,
        cart,
        refreshCart,
        addToCart,
        updateItem,
        removeItem,
        itemCount,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
