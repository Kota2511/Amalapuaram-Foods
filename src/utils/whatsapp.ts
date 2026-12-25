import type { CartItem, CartState, MenuCategory, OrderType } from '../types/ordering';

const ALLOWED_CATEGORIES = new Set<MenuCategory>([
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

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

/**
 * Validates and normalizes an Indian mobile number for WhatsApp click-to-chat.
 * Returns "91XXXXXXXXXX" (without +, spaces, or hyphens) or null if invalid.
 */
export function normalizeIndianMobileForWhatsApp(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');

  let national;
  if (digits.length === 10) {
    national = digits;
  } else if (digits.length === 12 && digits.startsWith('91')) {
    national = digits.slice(2);
  } else {
    // Reject 11-digit 0-prefixed strings so Indian STD landlines (e.g. Amalapuram 08856) are never treated as mobile.
    return null;
  }

  if (!/^[6-9]\d{9}$/.test(national)) {
    return null;
  }

  if (/^(\d)\1{9}$/.test(national)) {
    return null;
  }

  return `91${national}`;
}

export function isValidIndianMobileInput(raw: string): boolean {
  return normalizeIndianMobileForWhatsApp(raw) !== null;
}

export function buildWhatsAppOrderMessage(input: {
  restaurantName: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  items: { name: string; quantity: number; lineTotalInr: number }[];
  subtotalInr: number;
  deliveryChargeInr: number | null;
  estimatedTotalInr: number;
  deliveryAddress?: string;
  specialInstructions?: string;
}): string {
  const lines = [
    'Hello! I would like to place an order.',
    '',
    `Restaurant: ${input.restaurantName}`,
    '',
    `Customer Name: ${input.customerName}`,
    `Customer Phone: ${input.customerPhone}`,
    '',
    `Order Type: ${input.orderType === 'delivery' ? 'Delivery' : 'Pickup'}`,
    '',
    'Items:',
    ...input.items.map(
      (item, index) => `${index + 1}. ${item.name} x ${item.quantity} — ₹${item.lineTotalInr}`,
    ),
    '',
    `Subtotal: ₹${input.subtotalInr}`,
  ];

  if (input.orderType === 'delivery' && typeof input.deliveryChargeInr === 'number') {
    lines.push(`Delivery Charge: ₹${input.deliveryChargeInr}`);
  }

  lines.push(`Estimated Total: ₹${input.estimatedTotalInr}`);

  if (input.orderType === 'delivery' && input.deliveryAddress?.trim()) {
    lines.push('', `Delivery Address: ${input.deliveryAddress.trim()}`);
  }

  if (input.specialInstructions?.trim()) {
    lines.push('', `Special Instructions: ${input.specialInstructions.trim()}`);
  }

  lines.push(
    '',
    'Please confirm item availability, final price, and estimated preparation/delivery time.',
    '',
    'Thank you!',
  );

  return lines.join('\n');
}

export function buildWhatsAppClickToChatUrl(
  whatsappNumber: string,
  message: string,
): string | null {
  const normalized = normalizeIndianMobileForWhatsApp(whatsappNumber);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function isSafeWhatsAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'wa.me' &&
      /^\/91[6-9]\d{9}$/.test(parsed.pathname)
    );
  } catch {
    return false;
  }
}

export function sanitizeStoredCart(raw: unknown): CartState {
  if (!raw || typeof raw !== 'object') {
    return { restaurant: null, items: [] };
  }

  const candidate = raw as Partial<CartState>;
  const placeId = candidate.restaurant?.placeId;
  const name = candidate.restaurant?.name;

  if (
    typeof placeId !== 'string' ||
    !placeId.trim() ||
    typeof name !== 'string' ||
    !name.trim() ||
    !Array.isArray(candidate.items)
  ) {
    return { restaurant: null, items: [] };
  }

  const cleanItems: CartItem[] = [];
  for (const rawItem of candidate.items) {
    if (!rawItem || typeof rawItem !== 'object') continue;
    const item = rawItem as Partial<CartItem>;
    if (
      typeof item.menuItemId !== 'string' ||
      !item.menuItemId ||
      typeof item.name !== 'string' ||
      !item.name ||
      typeof item.priceInr !== 'number' ||
      !Number.isFinite(item.priceInr) ||
      item.priceInr <= 0 ||
      typeof item.quantity !== 'number' ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 50
    ) {
      continue;
    }

    cleanItems.push({
      menuItemId: item.menuItemId,
      name: item.name,
      priceInr: item.priceInr,
      quantity: item.quantity,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : null,
      imageType:
        item.imageType === 'verified' || item.imageType === 'illustrative' ? item.imageType : null,
      dietary: item.dietary === 'veg' || item.dietary === 'non-veg' ? item.dietary : 'unknown',
      category: item.category && ALLOWED_CATEGORIES.has(item.category) ? item.category : 'Snacks',
      available: item.available !== false,
    });
  }

  if (cleanItems.length === 0) {
    return { restaurant: null, items: [] };
  }

  return {
    restaurant: { placeId: placeId.trim(), name: name.trim() },
    items: cleanItems,
  };
}
