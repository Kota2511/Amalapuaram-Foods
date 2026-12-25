import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { useCart } from '../hooks/useCart';
import { formatInr } from '../utils/whatsapp';

export function CartDrawer() {
  const {
    restaurant,
    items,
    totalQuantity,
    subtotalInr,
    isDrawerOpen,
    closeDrawer,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Your order cart"
    >
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className="fixed inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
      />

      <aside className="bg-cream border-border relative z-10 flex h-full w-full max-w-md flex-col border-l shadow-2xl">
        <div className="border-border bg-surface flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="bg-accent-soft text-accent flex h-9 w-9 items-center justify-center rounded-xl">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-sans text-charcoal text-base font-bold">Your Cart</h2>
              <p className="text-muted text-xs">
                {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="border-border text-charcoal-soft hover:bg-cream-deep hover:text-charcoal inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 || !restaurant ? (
            <div className="border-border bg-surface flex h-full min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center">
              <div className="bg-accent-soft text-accent flex h-14 w-14 items-center justify-center rounded-2xl">
                <ShoppingBag className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="text-charcoal mt-4 text-lg font-bold">Your cart is empty</h3>
              <p className="text-charcoal-soft mt-2 max-w-xs text-sm leading-relaxed">
                Explore Amalapuram restaurants and add available menu items to place an order on
                WhatsApp.
              </p>
              <Link
                to="/explore"
                onClick={closeDrawer}
                className="bg-accent hover:bg-accent-hover mt-5 inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                Explore Restaurants
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-border bg-surface rounded-2xl border px-4 py-3">
                <p className="text-muted text-[11px] font-bold tracking-wider uppercase">
                  Ordering from
                </p>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <Link
                    to={`/restaurants/${encodeURIComponent(restaurant.placeId)}`}
                    onClick={closeDrawer}
                    className="text-charcoal hover:text-accent truncate text-sm font-bold transition-colors"
                  >
                    {restaurant.name}
                  </Link>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-spice hover:text-spice/80 inline-flex shrink-0 items-center gap-1 text-xs font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.menuItemId}
                    className="border-border bg-surface rounded-2xl border p-4 shadow-[var(--shadow-card)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-charcoal text-sm font-bold leading-snug">{item.name}</p>
                        <p className="text-muted mt-0.5 text-xs">
                          {formatInr(item.priceInr)} each · {item.category}
                        </p>
                        {!item.available && (
                          <p className="text-spice mt-1 text-xs font-semibold">
                            Currently unavailable — remove to continue
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.menuItemId)}
                        aria-label={`Remove ${item.name}`}
                        className="text-muted hover:text-spice rounded-lg p-1 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="border-border bg-cream inline-flex items-center rounded-xl border">
                        <button
                          type="button"
                          onClick={() => decrementItem(item.menuItemId)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="text-charcoal hover:bg-cream-deep flex h-8 w-8 items-center justify-center rounded-l-xl transition-colors"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span
                          className="text-charcoal min-w-8 text-center text-sm font-bold"
                          aria-label={`Quantity ${item.quantity}`}
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementItem(item.menuItemId)}
                          disabled={!item.available || item.quantity >= 50}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="text-charcoal hover:bg-cream-deep flex h-8 w-8 items-center justify-center rounded-r-xl transition-colors disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-charcoal text-sm font-bold">
                        {formatInr(item.priceInr * item.quantity)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {items.length > 0 && restaurant && (
          <div className="border-border bg-surface border-t px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-charcoal-soft font-medium">
                Subtotal ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
              </span>
              <span className="text-charcoal text-lg font-bold">{formatInr(subtotalInr)}</span>
            </div>
            <p className="text-muted mt-1 text-[11px] leading-relaxed">
              Final price and availability are confirmed by the restaurant on WhatsApp.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="bg-accent hover:bg-accent-hover inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors"
              >
                Proceed to Checkout
              </Link>
              <button
                type="button"
                onClick={closeDrawer}
                className="border-border text-charcoal hover:bg-cream-deep inline-flex w-full items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
