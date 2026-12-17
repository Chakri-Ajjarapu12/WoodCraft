import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);
const emptyCart = { items: [], subtotal: 0, delivery: 0, total: 0, count: 0 };

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const applyCart = (data) => setCart(data || emptyCart);
  const applyWishlist = (data) => setWishlist(data?.items || []);

  const refresh = useCallback(async () => {
    if (!user || user.role !== "CUSTOMER") {
      setCart(emptyCart);
      setWishlist([]);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [cartResponse, wishlistResponse] = await Promise.all([
        api.get("/cart"),
        api.get("/wishlist"),
      ]);
      applyCart(cartResponse.data.data);
      applyWishlist(wishlistResponse.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Your saved shopping data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!user || user.role !== "CUSTOMER") {
      setCart(emptyCart);
      setWishlist([]);
      setError("");
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setError("");
    Promise.all([api.get("/cart"), api.get("/wishlist")])
      .then(([cartResponse, wishlistResponse]) => {
        if (!active) return;
        applyCart(cartResponse.data.data);
        applyWishlist(wishlistResponse.data.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Your saved shopping data could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [authLoading, user]);

  const addItem = async (product, quantity = 1, customization = null) => {
    setError("");
    const config = customization
      ? {
          width: customization.dimensions?.width,
          height: customization.dimensions?.height,
          depth: customization.dimensions?.depth,
          unit: customization.dimensions?.unit,
          woodTypeId: customization.woodType?.id || null,
          color: customization.color,
          finish: customization.finish,
          notes: customization.notes,
          drawers: customization.drawers,
          doors: customization.doors,
          shelves: customization.shelves,
        }
      : undefined;
    try {
      const response = await api.post("/cart/items", {
        productId: product.id,
        quantity,
        ...(config ? { customization: config } : {}),
      });
      applyCart(response.data.data);
      return response.data.data;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "The product could not be added to your cart.");
      throw requestError;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    setError("");
    try {
      const response = await api.patch(`/cart/items/${itemId}`, { quantity });
      applyCart(response.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Cart quantity could not be updated.");
      throw requestError;
    }
  };

  const removeItem = async (itemId) => {
    setError("");
    try {
      const response = await api.delete(`/cart/items/${itemId}`);
      applyCart(response.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "The cart item could not be removed.");
      throw requestError;
    }
  };

  const clearCart = async () => {
    const response = await api.delete("/cart");
    applyCart(response.data.data);
  };

  const toggleWishlist = async (product) => {
    setError("");
    const saved = wishlist.some((item) => item.product.id === product.id);
    try {
      const response = saved
        ? await api.delete(`/wishlist/items/${product.id}`)
        : await api.post("/wishlist/items", { productId: product.id });
      applyWishlist(response.data.data);
      return !saved;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Wishlist could not be updated.");
      throw requestError;
    }
  };

  const moveWishlistToCart = async (productId, quantity = 1) => {
    setError("");
    try {
      const response = await api.post(`/wishlist/items/${productId}/move-to-cart`, { quantity });
      applyCart(response.data.data.cart);
      applyWishlist(response.data.data.wishlist);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "The saved product could not be moved to your cart.");
      throw requestError;
    }
  };

  const value = useMemo(() => ({
    items: cart.items,
    subtotal: cart.subtotal,
    delivery: cart.delivery,
    total: cart.total,
    count: cart.count,
    wishlist,
    wishlistCount: wishlist.length,
    loading,
    error,
    refresh,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    toggleWishlist,
    moveWishlistToCart,
  }), [cart, wishlist, loading, error, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
