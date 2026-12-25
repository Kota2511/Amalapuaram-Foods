import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const CONFIG_PATH = resolve(process.cwd(), 'server', 'data', 'restaurantOrderingConfig.json');

const ALLOWED_MENU_CATEGORIES = new Set([
  'Breakfast',
  'Lunch',
  'Dinner',
  'Biryani',
  'Meals',
  'Starters',
  'Snacks',
  'Beverages',
  'Desserts',
]);

const ALLOWED_DIETARY = new Set(['veg', 'non-veg', 'unknown']);
const ALLOWED_IMAGE_TYPES = new Set(['verified', 'illustrative']);

/**
 * Validates and normalizes an Indian mobile number for WhatsApp click-to-chat (wa.me).
 * Returns "91XXXXXXXXXX" (no +, spaces, or hyphens) or null if invalid.
 */
export function normalizeIndianWhatsAppNumber(raw) {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');

  let nationalTen;
  if (digits.length === 10) {
    nationalTen = digits;
  } else if (digits.length === 12 && digits.startsWith('91')) {
    nationalTen = digits.slice(2);
  } else {
    // Reject 11-digit 0-prefixed strings so Indian STD landlines (e.g. Amalapuram 08856) are never treated as mobile.
    return null;
  }

  // Indian mobile numbers start with 6, 7, 8, or 9 and are 10 digits.
  if (!/^[6-9]\d{9}$/.test(nationalTen)) {
    return null;
  }

  // Reject obviously invalid repeated-digit placeholders.
  if (/^(\d)\1{9}$/.test(nationalTen)) {
    return null;
  }

  return `91${nationalTen}`;
}

export function isValidSafeImageUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeMenuItem(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const priceInr = raw.priceInr;

  if (!id || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) return null;
  if (!name || name.length > 140) return null;
  if (
    typeof priceInr !== 'number' ||
    !Number.isFinite(priceInr) ||
    priceInr <= 0 ||
    priceInr > 50000
  ) {
    return null;
  }

  const category = ALLOWED_MENU_CATEGORIES.has(raw.category) ? raw.category : 'Snacks';
  const dietary = ALLOWED_DIETARY.has(raw.dietary) ? raw.dietary : 'unknown';
  const imageUrl = isValidSafeImageUrl(raw.imageUrl) ? raw.imageUrl.trim() : null;
  const imageType =
    imageUrl && ALLOWED_IMAGE_TYPES.has(raw.imageType)
      ? raw.imageType
      : imageUrl
        ? 'illustrative'
        : null;

  return {
    id,
    name,
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 320) : '',
    priceInr: Number(priceInr.toFixed(2)),
    category,
    imageUrl,
    imageType,
    available: raw.available !== false,
    dietary,
  };
}

function loadRawConfig() {
  if (!existsSync(CONFIG_PATH)) {
    return { restaurants: {} };
  }

  try {
    const parsed = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || typeof parsed.restaurants !== 'object') {
      return { restaurants: {} };
    }
    return parsed;
  } catch {
    console.error(
      '[Ordering Config] Failed to parse restaurantOrderingConfig.json; using empty config.',
    );
    return { restaurants: {} };
  }
}

export function getRestaurantOrderingConfig(placeId) {
  const config = loadRawConfig();
  const entry = config.restaurants?.[placeId];

  if (!entry || typeof entry !== 'object') {
    return {
      whatsappEnabled: false,
      whatsappNumber: null,
      pickupAvailable: false,
      deliveryAvailable: false,
      deliveryChargeInr: null,
      menuLastUpdated: null,
      menu: [],
    };
  }

  const normalizedWhatsApp =
    entry.whatsappAuthorized === true ? normalizeIndianWhatsAppNumber(entry.whatsappNumber) : null;

  const menu = Array.isArray(entry.menu) ? entry.menu.map(sanitizeMenuItem).filter(Boolean) : [];

  const deliveryChargeInr =
    typeof entry.deliveryChargeInr === 'number' &&
    Number.isFinite(entry.deliveryChargeInr) &&
    entry.deliveryChargeInr >= 0 &&
    entry.deliveryChargeInr <= 5000
      ? Number(entry.deliveryChargeInr.toFixed(2))
      : null;

  return {
    whatsappEnabled: Boolean(normalizedWhatsApp),
    whatsappNumber: normalizedWhatsApp,
    pickupAvailable: entry.pickupAvailable !== false,
    deliveryAvailable: entry.deliveryAvailable === true,
    deliveryChargeInr: entry.deliveryAvailable === true ? deliveryChargeInr : null,
    menuLastUpdated: typeof entry.menuLastUpdated === 'string' ? entry.menuLastUpdated : null,
    menu,
  };
}

export function getRestaurantOrderingSummary(placeId) {
  const full = getRestaurantOrderingConfig(placeId);
  return {
    whatsappEnabled: full.whatsappEnabled,
    pickupAvailable: full.pickupAvailable,
    deliveryAvailable: full.deliveryAvailable,
    deliveryChargeInr: full.deliveryChargeInr,
    menuItemCount: full.menu.length,
    menuLastUpdated: full.menuLastUpdated,
  };
}

/**
 * Formats the exact WhatsApp order message text safely (supports English & Telugu Unicode).
 */
export function buildWhatsAppOrderMessage({
  restaurantName,
  customerName,
  customerPhone,
  orderType,
  items,
  subtotalInr,
  deliveryChargeInr,
  estimatedTotalInr,
  deliveryAddress,
  specialInstructions,
}) {
  const lines = [
    'Hello! I would like to place an order.',
    '',
    `Restaurant: ${restaurantName}`,
    '',
    `Customer Name: ${customerName}`,
    `Customer Phone: ${customerPhone}`,
    '',
    `Order Type: ${orderType === 'delivery' ? 'Delivery' : 'Pickup'}`,
    '',
    'Items:',
    ...items.map(
      (item, index) => `${index + 1}. ${item.name} x ${item.quantity} — ₹${item.lineTotalInr}`,
    ),
    '',
    `Subtotal: ₹${subtotalInr}`,
  ];

  if (orderType === 'delivery' && typeof deliveryChargeInr === 'number') {
    lines.push(`Delivery Charge: ₹${deliveryChargeInr}`);
  }

  lines.push(`Estimated Total: ₹${estimatedTotalInr}`);

  if (orderType === 'delivery' && deliveryAddress) {
    lines.push('', `Delivery Address: ${deliveryAddress}`);
  }

  if (specialInstructions) {
    lines.push('', `Special Instructions: ${specialInstructions}`);
  }

  lines.push(
    '',
    'Please confirm item availability, final price, and estimated preparation/delivery time.',
    '',
    'Thank you!',
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber, message) {
  const normalized = normalizeIndianWhatsAppNumber(whatsappNumber);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Server-authoritative order validation & total calculation.
 * Never trusts client-provided prices, totals, item names, or WhatsApp numbers.
 */
export function prepareWhatsAppOrder(input, resolveRestaurantName) {
  if (!input || typeof input !== 'object') {
    return { ok: false, status: 400, code: 'INVALID_PAYLOAD', error: 'Invalid order payload.' };
  }

  const placeId = typeof input.placeId === 'string' ? input.placeId.trim() : '';
  if (!/^[A-Za-z0-9_-]{8,255}$/.test(placeId)) {
    return { ok: false, status: 400, code: 'INVALID_PLACE_ID', error: 'Invalid restaurant ID.' };
  }

  const ordering = getRestaurantOrderingConfig(placeId);
  if (!ordering.whatsappEnabled || !ordering.whatsappNumber) {
    return {
      ok: false,
      status: 403,
      code: 'WHATSAPP_UNAVAILABLE',
      error: 'WhatsApp ordering is not available for this restaurant yet.',
    };
  }

  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : '';
  if (!customerName || customerName.length > 100) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_CUSTOMER_NAME',
      error: 'Please enter a valid customer name (1–100 characters).',
    };
  }

  const normalizedCustomerPhone = normalizeIndianWhatsAppNumber(input.customerPhone);
  if (!normalizedCustomerPhone) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_CUSTOMER_PHONE',
      error: 'Please enter a valid 10-digit Indian mobile number.',
    };
  }
  const displayCustomerPhone = normalizedCustomerPhone.slice(2);

  const orderType =
    input.orderType === 'delivery' ? 'delivery' : input.orderType === 'pickup' ? 'pickup' : null;
  if (!orderType) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_ORDER_TYPE',
      error: 'Order type must be Pickup or Delivery.',
    };
  }

  if (orderType === 'delivery' && !ordering.deliveryAvailable) {
    return {
      ok: false,
      status: 400,
      code: 'DELIVERY_UNAVAILABLE',
      error: 'Delivery is not configured for this restaurant. Please choose Pickup.',
    };
  }

  if (orderType === 'pickup' && !ordering.pickupAvailable) {
    return {
      ok: false,
      status: 400,
      code: 'PICKUP_UNAVAILABLE',
      error: 'Pickup is not available for this restaurant.',
    };
  }

  const deliveryAddress =
    typeof input.deliveryAddress === 'string' ? input.deliveryAddress.trim().slice(0, 300) : '';
  if (orderType === 'delivery' && deliveryAddress.length < 8) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_DELIVERY_ADDRESS',
      error: 'Please enter a complete delivery address.',
    };
  }

  const specialInstructions =
    typeof input.specialInstructions === 'string'
      ? input.specialInstructions.trim().slice(0, 300)
      : '';

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_ORDER',
      error: 'Please add at least one menu item to your cart.',
    };
  }

  const menuById = new Map(ordering.menu.map((item) => [item.id, item]));
  const aggregatedQuantities = new Map();

  for (const rawItem of input.items) {
    const menuItemId = typeof rawItem?.menuItemId === 'string' ? rawItem.menuItemId.trim() : '';
    const quantity = rawItem?.quantity;

    if (
      !menuItemId ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50
    ) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ITEM_QUANTITY',
        error: 'Each item must have a valid quantity between 1 and 50.',
      };
    }

    const nextQty = (aggregatedQuantities.get(menuItemId) ?? 0) + quantity;
    if (nextQty > 50) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_ITEM_QUANTITY',
        error: 'Maximum quantity per item is 50.',
      };
    }
    aggregatedQuantities.set(menuItemId, nextQty);
  }

  const verifiedItems = [];
  let subtotalInr = 0;

  for (const [menuItemId, quantity] of aggregatedQuantities.entries()) {
    const authoritative = menuById.get(menuItemId);
    if (!authoritative) {
      return {
        ok: false,
        status: 400,
        code: 'ITEM_NOT_FOUND',
        error: 'One or more items are no longer on this restaurant menu.',
      };
    }

    if (!authoritative.available) {
      return {
        ok: false,
        status: 409,
        code: 'ITEM_UNAVAILABLE',
        error: `"${authoritative.name}" is currently unavailable.`,
      };
    }

    const lineTotalInr = Number((authoritative.priceInr * quantity).toFixed(2));
    subtotalInr = Number((subtotalInr + lineTotalInr).toFixed(2));

    verifiedItems.push({
      id: authoritative.id,
      name: authoritative.name,
      unitPriceInr: authoritative.priceInr,
      quantity,
      lineTotalInr,
    });
  }

  const deliveryChargeInr =
    orderType === 'delivery' && typeof ordering.deliveryChargeInr === 'number'
      ? ordering.deliveryChargeInr
      : null;

  const estimatedTotalInr = Number((subtotalInr + (deliveryChargeInr ?? 0)).toFixed(2));

  const restaurantName = resolveRestaurantName() || 'Selected Restaurant';

  const message = buildWhatsAppOrderMessage({
    restaurantName,
    customerName,
    customerPhone: displayCustomerPhone,
    orderType,
    items: verifiedItems,
    subtotalInr,
    deliveryChargeInr,
    estimatedTotalInr,
    deliveryAddress: orderType === 'delivery' ? deliveryAddress : '',
    specialInstructions,
  });

  const whatsappUrl = buildWhatsAppUrl(ordering.whatsappNumber, message);
  if (!whatsappUrl) {
    return {
      ok: false,
      status: 500,
      code: 'WHATSAPP_URL_ERROR',
      error: 'Unable to construct a valid WhatsApp link for this restaurant.',
    };
  }

  return {
    ok: true,
    status: 'waiting_for_confirmation',
    whatsappUrl,
    message,
    orderSummary: {
      placeId,
      restaurantName,
      orderType,
      items: verifiedItems,
      subtotalInr,
      deliveryChargeInr,
      estimatedTotalInr,
      deliveryChargeNote:
        orderType === 'delivery' && deliveryChargeInr === null
          ? 'Delivery charge (if any) will be confirmed by the restaurant.'
          : null,
    },
  };
}
