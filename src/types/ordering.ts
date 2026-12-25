export type MenuCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Biryani'
  | 'Meals'
  | 'Starters'
  | 'Snacks'
  | 'Beverages'
  | 'Desserts';

export type DietaryLabel = 'veg' | 'non-veg' | 'unknown';

export type OrderType = 'pickup' | 'delivery';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  priceInr: number;
  category: MenuCategory;
  imageUrl: string | null;
  imageType: 'verified' | 'illustrative' | null;
  available: boolean;
  dietary: DietaryLabel;
}

export interface RestaurantOrderingSummary {
  whatsappEnabled: boolean;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  deliveryChargeInr: number | null;
  menuItemCount: number;
  menuLastUpdated: string | null;
}

export interface RestaurantOrderingConfig {
  whatsappEnabled: boolean;
  whatsappNumber: string | null;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  deliveryChargeInr: number | null;
  menuLastUpdated: string | null;
  menu: MenuItem[];
}

export interface CartRestaurantRef {
  placeId: string;
  name: string;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  priceInr: number;
  quantity: number;
  imageUrl: string | null;
  imageType: 'verified' | 'illustrative' | null;
  dietary: DietaryLabel;
  category: MenuCategory;
  available: boolean;
}

export interface CartState {
  restaurant: CartRestaurantRef | null;
  items: CartItem[];
}

export interface PrepareOrderRequest {
  placeId: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  deliveryAddress?: string;
  specialInstructions?: string;
  items: { menuItemId: string; quantity: number }[];
}

export interface PreparedOrderSummaryItem {
  id: string;
  name: string;
  unitPriceInr: number;
  quantity: number;
  lineTotalInr: number;
}

export interface PreparedOrderResponse {
  status: 'waiting_for_confirmation';
  whatsappUrl: string;
  message: string;
  orderSummary: {
    placeId: string;
    restaurantName: string;
    orderType: OrderType;
    items: PreparedOrderSummaryItem[];
    subtotalInr: number;
    deliveryChargeInr: number | null;
    estimatedTotalInr: number;
    deliveryChargeNote: string | null;
  };
}
