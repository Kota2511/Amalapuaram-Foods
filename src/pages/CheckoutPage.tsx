import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useCart } from '../hooks/useCart';
import { ApiRequestError, fetchRestaurantMenu, prepareOrderOnServer } from '../services/placesApi';
import type { OrderType, PreparedOrderResponse, RestaurantOrderingConfig } from '../types/ordering';
import { formatInr, isSafeWhatsAppUrl, isValidIndianMobileInput } from '../utils/whatsapp';

interface FormErrors {
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
}

export function CheckoutPage() {
  const {
    restaurant,
    items,
    totalQuantity,
    subtotalInr,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    syncCartWithServerMenu,
  } = useCart();

  const [orderingConfig, setOrderingConfig] = useState<RestaurantOrderingConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [preparedOrder, setPreparedOrder] = useState<PreparedOrderResponse | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const placeId = restaurant?.placeId;

  useEffect(() => {
    if (!placeId) return;
    const controller = new AbortController();

    fetchRestaurantMenu(placeId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setOrderingConfig(res.ordering);
        setConfigError(null);

        const syncResult = syncCartWithServerMenu(res.ordering);
        const notes: string[] = [];
        if (syncResult.changedPriceCount > 0) {
          notes.push(`${syncResult.changedPriceCount} item price(s) updated from latest menu`);
        }
        if (syncResult.unavailableCount > 0) {
          notes.push(`${syncResult.unavailableCount} item(s) are currently unavailable`);
        }
        if (syncResult.removedCount > 0) {
          notes.push(`${syncResult.removedCount} item(s) are no longer on the menu`);
        }
        setSyncNotice(notes.length > 0 ? notes.join(' · ') : null);

        if (!res.ordering.pickupAvailable && res.ordering.deliveryAvailable) {
          setOrderType('delivery');
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setConfigError(
          err instanceof ApiRequestError
            ? err.message
            : 'Unable to verify restaurant ordering status right now.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingConfig(false);
        }
      });

    return () => controller.abort();
  }, [placeId, syncCartWithServerMenu]);

  if (!restaurant || items.length === 0) {
    if (preparedOrder) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
          <div className="border-border bg-surface rounded-3xl border p-7 shadow-[var(--shadow-card)] sm:p-9">
            <div className="bg-leaf-soft text-leaf flex h-12 w-12 items-center justify-center rounded-2xl">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-charcoal mt-4 text-2xl font-bold sm:text-3xl">
              Waiting for restaurant confirmation
            </h1>
            <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
              Your order message for{' '}
              <strong className="text-charcoal">{preparedOrder.orderSummary.restaurantName}</strong>{' '}
              is ready. Please review and manually send it in WhatsApp. An order is not confirmed
              until the restaurant replies.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {isSafeWhatsAppUrl(preparedOrder.whatsappUrl) && (
                <a
                  href={preparedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open WhatsApp Again</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              <Link
                to="/explore"
                className="border-border text-charcoal hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                <span>Explore Restaurants</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <div className="bg-accent-soft text-accent mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
          <ShoppingBag className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-charcoal mt-4 text-3xl font-bold">Your cart is empty</h1>
        <p className="text-charcoal-soft mt-2 text-sm leading-relaxed sm:text-base">
          Select food items from a restaurant with verified WhatsApp ordering enabled to proceed to
          checkout.
        </p>
        <Link
          to="/explore"
          className="bg-accent hover:bg-accent-hover mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors"
        >
          <span>Explore Restaurants</span>
        </Link>
      </div>
    );
  }

  const hasUnavailableItems = items.some((item) => !item.available);
  const whatsappEnabled = Boolean(orderingConfig?.whatsappEnabled);
  const deliveryAvailable = Boolean(orderingConfig?.deliveryAvailable);
  const pickupAvailable = orderingConfig ? orderingConfig.pickupAvailable : true;

  const configuredDeliveryCharge =
    orderType === 'delivery' && typeof orderingConfig?.deliveryChargeInr === 'number'
      ? orderingConfig.deliveryChargeInr
      : null;

  const estimatedTotalInr = Number((subtotalInr + (configuredDeliveryCharge ?? 0)).toFixed(2));

  const validateForm = (): boolean => {
    const errors: FormErrors = {};

    if (customerName.trim().length < 2) {
      errors.customerName = 'Please enter your full name.';
    }
    if (!isValidIndianMobileInput(customerPhone)) {
      errors.customerPhone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (orderType === 'delivery' && deliveryAddress.trim().length < 8) {
      errors.deliveryAddress = 'Please enter your complete delivery address.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setPopupBlocked(false);

    if (!validateForm()) return;

    if (!whatsappEnabled) {
      setSubmitError('WhatsApp ordering is not available for this restaurant yet.');
      return;
    }

    if (hasUnavailableItems) {
      setSubmitError('Please remove unavailable items before placing your order.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await prepareOrderOnServer({
        placeId: restaurant.placeId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : undefined,
        specialInstructions: specialInstructions.trim() || undefined,
        items: items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
        })),
      });

      if (!isSafeWhatsAppUrl(response.whatsappUrl)) {
        throw new Error('Server returned an invalid WhatsApp URL.');
      }

      setPreparedOrder(response);

      const opened = window.open(response.whatsappUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        setPopupBlocked(true);
      }
    } catch (err: unknown) {
      setSubmitError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to open WhatsApp order right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!preparedOrder) return;
    try {
      await navigator.clipboard.writeText(preparedOrder.message);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      setCopiedMessage(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        to={`/restaurants/${encodeURIComponent(restaurant.placeId)}`}
        className="text-charcoal-soft hover:text-accent inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to {restaurant.name}</span>
      </Link>

      <div className="mt-4">
        <p className="text-accent text-xs font-bold tracking-wider uppercase">WhatsApp Ordering</p>
        <h1 className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl">Checkout</h1>
        <p className="text-charcoal-soft mt-2 text-sm sm:text-base">
          Review your order from <strong className="text-charcoal">{restaurant.name}</strong> and
          send it directly via WhatsApp.
        </p>
      </div>

      {syncNotice && (
        <div className="border-accent-border bg-accent-soft text-charcoal mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm">
          <AlertTriangle className="text-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{syncNotice}</p>
        </div>
      )}

      {configError && (
        <div className="border-spice/30 bg-spice-soft text-spice mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{configError}</p>
        </div>
      )}

      {!loadingConfig && orderingConfig && !whatsappEnabled && (
        <div
          role="note"
          className="border-border bg-surface text-charcoal-soft mt-5 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm"
        >
          <MessageCircle className="text-muted mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="text-charcoal">
              WhatsApp ordering is not available for this restaurant yet.
            </strong>{' '}
            Ordering stays disabled until the restaurant provides an authorized WhatsApp number.
          </p>
        </div>
      )}

      {preparedOrder && (
        <div
          role="status"
          className="border-leaf/30 bg-leaf-soft mt-6 rounded-3xl border p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="text-leaf mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-leaf text-xs font-bold tracking-wider uppercase">
                  Status: Waiting for restaurant confirmation
                </p>
                <h2 className="text-charcoal mt-1 text-xl font-bold">
                  {popupBlocked
                    ? 'WhatsApp was blocked by your browser'
                    : 'WhatsApp opened with your order message'}
                </h2>
                <p className="text-charcoal-soft mt-1.5 max-w-2xl text-sm leading-relaxed">
                  Messages are <strong>never sent automatically</strong>. Please review the
                  pre-filled text inside WhatsApp and tap Send manually. Your order is not confirmed
                  until the restaurant responds.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={preparedOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Open WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleCopyMessage}
              className="border-border bg-surface text-charcoal hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              {copiedMessage ? (
                <>
                  <Check className="text-leaf h-4 w-4" aria-hidden="true" />
                  <span className="text-leaf">Message Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Order Message</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={clearCart}
              className="border-border bg-surface text-charcoal-soft hover:text-charcoal inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <span>Clear Cart</span>
            </button>
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="border-border bg-surface rounded-3xl border p-6 shadow-[var(--shadow-card)] sm:p-7 lg:col-span-7"
        >
          <h2 className="text-charcoal text-xl font-bold">Customer Details</h2>
          <p className="text-muted mt-1 text-xs">
            Used only to prepare your WhatsApp message. Not stored in browser storage or server
            logs.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="checkout-name" className="text-charcoal block text-sm font-semibold">
                Customer Name <span className="text-spice">*</span>
              </label>
              <input
                id="checkout-name"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={customerName}
                onChange={(event) => {
                  setCustomerName(event.target.value);
                  if (formErrors.customerName) {
                    setFormErrors((prev) => ({ ...prev, customerName: undefined }));
                  }
                }}
                placeholder="Enter your name"
                className="border-border bg-cream/50 text-charcoal placeholder:text-muted focus:border-accent mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none"
              />
              {formErrors.customerName && (
                <p className="text-spice mt-1 text-xs font-medium">{formErrors.customerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-phone" className="text-charcoal block text-sm font-semibold">
                Customer Mobile Number <span className="text-spice">*</span>
              </label>
              <input
                id="checkout-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={16}
                value={customerPhone}
                onChange={(event) => {
                  setCustomerPhone(event.target.value);
                  if (formErrors.customerPhone) {
                    setFormErrors((prev) => ({ ...prev, customerPhone: undefined }));
                  }
                }}
                placeholder="10-digit Indian mobile number"
                className="border-border bg-cream/50 text-charcoal placeholder:text-muted focus:border-accent mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none"
              />
              {formErrors.customerPhone && (
                <p className="text-spice mt-1 text-xs font-medium">{formErrors.customerPhone}</p>
              )}
            </div>

            <div>
              <span className="text-charcoal block text-sm font-semibold">
                Order Type <span className="text-spice">*</span>
              </span>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!pickupAvailable}
                  onClick={() => setOrderType('pickup')}
                  aria-pressed={orderType === 'pickup'}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    orderType === 'pickup'
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-cream/40 text-charcoal-soft hover:border-accent'
                  }`}
                >
                  Pickup
                </button>
                <button
                  type="button"
                  disabled={!deliveryAvailable}
                  onClick={() => setOrderType('delivery')}
                  aria-pressed={orderType === 'delivery'}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    orderType === 'delivery'
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-cream/40 text-charcoal-soft hover:border-accent'
                  }`}
                >
                  Delivery {!deliveryAvailable && orderingConfig ? '(Unavailable)' : ''}
                </button>
              </div>
              {orderingConfig && !deliveryAvailable && (
                <p className="text-muted mt-1.5 text-xs">
                  Delivery is not configured by this restaurant yet. Only Pickup is enabled.
                </p>
              )}
            </div>

            {orderType === 'delivery' && (
              <div>
                <label
                  htmlFor="checkout-address"
                  className="text-charcoal block text-sm font-semibold"
                >
                  Delivery Address <span className="text-spice">*</span>
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  maxLength={300}
                  value={deliveryAddress}
                  onChange={(event) => {
                    setDeliveryAddress(event.target.value);
                    if (formErrors.deliveryAddress) {
                      setFormErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                    }
                  }}
                  placeholder="House/flat number, street, landmark, Amalapuram"
                  className="border-border bg-cream/50 text-charcoal placeholder:text-muted focus:border-accent mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none"
                />
                {formErrors.deliveryAddress && (
                  <p className="text-spice mt-1 text-xs font-medium">
                    {formErrors.deliveryAddress}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="checkout-instructions"
                className="text-charcoal block text-sm font-semibold"
              >
                Special Instructions <span className="text-muted font-normal">(Optional)</span>
              </label>
              <textarea
                id="checkout-instructions"
                rows={2}
                maxLength={300}
                value={specialInstructions}
                onChange={(event) => setSpecialInstructions(event.target.value)}
                placeholder="Spice preference, cutlery request, landmark note..."
                className="border-border bg-cream/50 text-charcoal placeholder:text-muted focus:border-accent mt-1.5 w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none"
              />
            </div>

            {submitError && (
              <div
                role="alert"
                className="border-spice/30 bg-spice-soft text-spice rounded-xl border px-4 py-3 text-sm"
              >
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !whatsappEnabled || hasUnavailableItems}
              className="bg-accent hover:bg-accent-hover inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>
                {isSubmitting ? 'Preparing WhatsApp Order...' : 'Place Order on WhatsApp'}
              </span>
            </button>

            <p className="text-muted text-center text-xs leading-relaxed">
              Final price and availability are confirmed by the restaurant. WhatsApp opens for your
              manual review — no automatic message or payment happens here.
            </p>
          </div>
        </form>

        <aside className="border-border bg-surface h-fit rounded-3xl border p-6 shadow-[var(--shadow-card)] sm:p-7 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-muted text-[11px] font-bold tracking-wider uppercase">
                Order Summary
              </p>
              <h2 className="text-charcoal mt-0.5 text-xl font-bold">{restaurant.name}</h2>
            </div>
            <button
              type="button"
              onClick={clearCart}
              className="text-spice hover:text-spice/80 inline-flex items-center gap-1 text-xs font-semibold"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          <ul className="divide-border/80 mt-5 divide-y">
            {items.map((item) => (
              <li key={item.menuItemId} className="py-3.5 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-charcoal text-sm font-bold">{item.name}</p>
                    <p className="text-muted text-xs">{formatInr(item.priceInr)} each</p>
                    {!item.available && (
                      <p className="text-spice mt-0.5 text-xs font-semibold">Unavailable</p>
                    )}
                  </div>
                  <p className="text-charcoal shrink-0 text-sm font-bold">
                    {formatInr(item.priceInr * item.quantity)}
                  </p>
                </div>

                <div className="mt-2.5 flex items-center justify-between">
                  <div className="border-border bg-cream inline-flex items-center rounded-lg border">
                    <button
                      type="button"
                      onClick={() => decrementItem(item.menuItemId)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="text-charcoal hover:bg-cream-deep flex h-7 w-7 items-center justify-center rounded-l-lg"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="text-charcoal min-w-7 text-center text-xs font-bold">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => incrementItem(item.menuItemId)}
                      disabled={!item.available || item.quantity >= 50}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="text-charcoal hover:bg-cream-deep flex h-7 w-7 items-center justify-center rounded-r-lg disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.menuItemId)}
                    className="text-muted hover:text-spice text-xs font-semibold transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-border mt-5 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-charcoal-soft">
                Subtotal ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
              </span>
              <span className="text-charcoal font-semibold">{formatInr(subtotalInr)}</span>
            </div>

            {orderType === 'delivery' && (
              <div className="flex justify-between">
                <span className="text-charcoal-soft">Delivery Charge</span>
                <span className="text-charcoal font-semibold">
                  {configuredDeliveryCharge !== null
                    ? formatInr(configuredDeliveryCharge)
                    : 'Confirmed by restaurant'}
                </span>
              </div>
            )}

            <div className="border-border flex justify-between border-t pt-3 text-base">
              <span className="text-charcoal font-bold">Estimated Total</span>
              <span className="text-accent text-lg font-bold">{formatInr(estimatedTotalInr)}</span>
            </div>
          </div>

          <p className="text-muted mt-4 text-xs leading-relaxed">
            Final price and availability are confirmed by the restaurant. Order totals are
            re-calculated authoritatively on the server before generating your WhatsApp message.
          </p>
        </aside>
      </div>
    </div>
  );
}
