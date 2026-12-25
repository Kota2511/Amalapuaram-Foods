import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItem,
  CartRestaurantRef,
  CartState,
  MenuItem,
  RestaurantOrderingConfig,
} from '../types/ordering';
import { sanitizeStoredCart } from '../utils/whatsapp';

const CART_STORAGE_KEY = 'aff_cart_v1';
const MAX_ITEM_QUANTITY = 50;

interface PendingSwitch {
  restaurant: CartRestaurantRef;
  item: MenuItem;
  quantity: number;
}

interface CartContextValue {
  restaurant: CartRestaurantRef | null;
  items: CartItem[];
  totalQuantity: number;
  subtotalInr: number;
  isDrawerOpen: boolean;
  pendingSwitch: PendingSwitch | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (restaurant: CartRestaurantRef, item: MenuItem, quantity?: number) => void;
  confirmReplaceCart: () => void;
  cancelReplaceCart: () => void;
  incrementItem: (menuItemId: string) => void;
  decrementItem: (menuItemId: string) => void;
  removeItem: (menuItemId: string) => void;
  clearCart: () => void;
  syncCartWithServerMenu: (ordering: RestaurantOrderingConfig) => {
    changedPriceCount: number;
    unavailableCount: number;
    removedCount: number;
  };
  getItemQuantity: (placeId: string, menuItemId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartState {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { restaurant: null, items: [] };
    return sanitizeStoredCart(JSON.parse(raw));
  } catch {
    return { restaurant: null, items: [] };
  }
}

function menuItemToCartItem(item: MenuItem, quantity: number): CartItem {
  return {
    menuItemId: item.id,
    name: item.name,
    priceInr: item.priceInr,
    quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.round(quantity))),
    imageUrl: item.imageUrl,
    imageType: item.imageType,
    dietary: item.dietary,
    category: item.category,
    available: item.available,
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(loadInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null);

  // Persist only restaurant reference & cart items (never customer phone or address).
  useEffect(() => {
    try {
      if (!cart.restaurant || cart.items.length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      }
    } catch {
      // Ignore storage quota / privacy mode errors safely.
    }
  }, [cart]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((restaurant: CartRestaurantRef, item: MenuItem, quantity = 1) => {
    if (!item.available || item.priceInr <= 0) return;
    const safeQty = Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.round(quantity)));

    setCart((prev) => {
      if (
        prev.restaurant &&
        prev.items.length > 0 &&
        prev.restaurant.placeId !== restaurant.placeId
      ) {
        setPendingSwitch({ restaurant, item, quantity: safeQty });
        return prev;
      }

      const existing = prev.items.find((entry) => entry.menuItemId === item.id);
      if (existing) {
        return {
          restaurant,
          items: prev.items.map((entry) =>
            entry.menuItemId === item.id
              ? {
                  ...entry,
                  priceInr: item.priceInr,
                  available: item.available,
                  quantity: Math.min(MAX_ITEM_QUANTITY, entry.quantity + safeQty),
                }
              : entry,
          ),
        };
      }

      return {
        restaurant,
        items: [...prev.items, menuItemToCartItem(item, safeQty)],
      };
    });
  }, []);

  const confirmReplaceCart = useCallback(() => {
    setPendingSwitch((pending) => {
      if (!pending) return null;
      setCart({
        restaurant: pending.restaurant,
        items: [menuItemToCartItem(pending.item, pending.quantity)],
      });
      setIsDrawerOpen(true);
      return null;
    });
  }, []);

  const cancelReplaceCart = useCallback(() => {
    setPendingSwitch(null);
  }, []);

  const incrementItem = useCallback((menuItemId: string) => {
    setCart((prev) => ({
      ...prev,
      items: prev.items.map((entry) =>
        entry.menuItemId === menuItemId
          ? { ...entry, quantity: Math.min(MAX_ITEM_QUANTITY, entry.quantity + 1) }
          : entry,
      ),
    }));
  }, []);

  const decrementItem = useCallback((menuItemId: string) => {
    setCart((prev) => {
      const nextItems = prev.items
        .map((entry) =>
          entry.menuItemId === menuItemId ? { ...entry, quantity: entry.quantity - 1 } : entry,
        )
        .filter((entry) => entry.quantity > 0);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setCart((prev) => {
      const nextItems = prev.items.filter((entry) => entry.menuItemId !== menuItemId);
      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart({ restaurant: null, items: [] });
  }, []);

  const syncCartWithServerMenu = useCallback((ordering: RestaurantOrderingConfig) => {
    const byId = new Map(ordering.menu.map((item) => [item.id, item]));
    let changedPriceCount = 0;
    let unavailableCount = 0;
    let removedCount = 0;

    setCart((prev) => {
      if (!prev.restaurant || prev.items.length === 0) return prev;
      const nextItems: CartItem[] = [];

      for (const entry of prev.items) {
        const authoritative = byId.get(entry.menuItemId);
        if (!authoritative) {
          removedCount += 1;
          continue;
        }
        if (authoritative.priceInr !== entry.priceInr) {
          changedPriceCount += 1;
        }
        if (!authoritative.available) {
          unavailableCount += 1;
        }
        nextItems.push({
          ...entry,
          name: authoritative.name,
          priceInr: authoritative.priceInr,
          available: authoritative.available,
          imageUrl: authoritative.imageUrl,
          imageType: authoritative.imageType,
          dietary: authoritative.dietary,
          category: authoritative.category,
        });
      }

      return {
        restaurant: nextItems.length > 0 ? prev.restaurant : null,
        items: nextItems,
      };
    });

    return { changedPriceCount, unavailableCount, removedCount };
  }, []);

  const getItemQuantity = useCallback(
    (placeId: string, menuItemId: string) => {
      if (cart.restaurant?.placeId !== placeId) return 0;
      return cart.items.find((entry) => entry.menuItemId === menuItemId)?.quantity ?? 0;
    },
    [cart],
  );

  const totalQuantity = useMemo(
    () => cart.items.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart.items],
  );

  const subtotalInr = useMemo(
    () =>
      Number(
        cart.items
          .reduce((sum, entry) => sum + (entry.available ? entry.priceInr * entry.quantity : 0), 0)
          .toFixed(2),
      ),
    [cart.items],
  );

  return (
    <CartContext.Provider
      value={{
        restaurant: cart.restaurant,
        items: cart.items,
        totalQuantity,
        subtotalInr,
        isDrawerOpen,
        pendingSwitch,
        openDrawer,
        closeDrawer,
        addItem,
        confirmReplaceCart,
        cancelReplaceCart,
        incrementItem,
        decrementItem,
        removeItem,
        clearCart,
        syncCartWithServerMenu,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside CartProvider.');
  }
  return context;
}
