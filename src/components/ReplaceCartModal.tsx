import { AlertCircle } from 'lucide-react';
import { useCart } from '../hooks/useCart';

export function ReplaceCartModal() {
  const { restaurant, pendingSwitch, confirmReplaceCart, cancelReplaceCart } = useCart();

  if (!pendingSwitch || !restaurant) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replace-cart-title"
    >
      <div
        aria-hidden="true"
        onClick={cancelReplaceCart}
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
      />

      <div className="border-border bg-surface relative z-10 w-full max-w-md rounded-3xl border p-6 shadow-2xl">
        <div className="bg-accent-soft text-accent flex h-12 w-12 items-center justify-center rounded-2xl">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 id="replace-cart-title" className="text-charcoal mt-4 text-xl font-bold">
          Replace cart items?
        </h2>
        <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
          Your cart currently contains items from{' '}
          <strong className="text-charcoal">{restaurant.name}</strong>. One WhatsApp order can only
          include items from a single restaurant. Replace your cart with{' '}
          <strong className="text-charcoal">{pendingSwitch.item.name}</strong> from{' '}
          <strong className="text-charcoal">{pendingSwitch.restaurant.name}</strong>?
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={cancelReplaceCart}
            className="border-border text-charcoal hover:bg-cream-deep rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
          >
            Keep Current Cart
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="bg-accent hover:bg-accent-hover rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            Replace Cart
          </button>
        </div>
      </div>
    </div>
  );
}
