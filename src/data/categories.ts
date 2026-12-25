import type { RestaurantCategory } from '../types/restaurant';

export interface CategoryMeta {
  id: RestaurantCategory;
  label: string;
}

export const RESTAURANT_CATEGORIES: CategoryMeta[] = [
  { id: 'All Restaurants', label: 'All Restaurants' },
  { id: 'Biryani', label: 'Biryani' },
  { id: 'Andhra', label: 'Andhra' },
  { id: 'South Indian', label: 'South Indian' },
  { id: 'Vegetarian', label: 'Vegetarian' },
  { id: 'Non-Vegetarian', label: 'Non-Vegetarian' },
  { id: 'Chinese', label: 'Chinese' },
  { id: 'Fast Food', label: 'Fast Food' },
  { id: 'Cafes', label: 'Cafes' },
];
