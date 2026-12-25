import { ArrowRight, MapPin, Navigation } from 'lucide-react';
import { Link } from 'react-router';
import type { Restaurant } from '../types/restaurant';
import { getDirectionsUrl, getRestaurantLocationLabel } from '../utils/restaurantFilters';
import { RatingBadge } from './RatingBadge';
import { RestaurantImage } from './RestaurantImage';

interface RestaurantCardProps {
  restaurant: Restaurant;
  rank?: number;
  showRankScore?: boolean;
}

export function RestaurantCard({ restaurant, rank, showRankScore = false }: RestaurantCardProps) {
  const locationLabel = getRestaurantLocationLabel(restaurant);
  const primaryPhoto = restaurant.photos[0];
  const directionsUrl = getDirectionsUrl(restaurant);
  const detailsPath = `/restaurants/${encodeURIComponent(restaurant.placeId)}`;
  const cuisineLabel =
    restaurant.categories.length > 0
      ? restaurant.categories.slice(0, 2).join(' · ')
      : (restaurant.primaryTypeDisplayName ?? 'Not available');

  return (
    <article className="border-border bg-surface group relative flex h-full flex-col overflow-hidden rounded-2xl border shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)]">
      <div className="bg-cream-deep relative aspect-4/3 overflow-hidden">
        <RestaurantImage
          photo={primaryPhoto}
          alt={primaryPhoto ? restaurant.name : `${restaurant.name} — no photo available`}
          googleMapsPhotosUri={restaurant.googleMapsLinks?.photosUri ?? null}
          className="transition-transform duration-300 group-hover:scale-105"
        />

        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {typeof rank === 'number' && (
            <span className="bg-charcoal/90 rounded-full px-2.5 py-0.5 text-xs font-bold text-white backdrop-blur-xs">
              #{rank}
            </span>
          )}
          {restaurant.ordering?.whatsappEnabled && (
            <span className="bg-leaf-soft/95 text-leaf border-leaf/25 rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs">
              WhatsApp Order
            </span>
          )}
          {restaurant.vegetarianStatus === 'vegetarian-only' && (
            <span className="bg-leaf-soft/95 text-leaf border-leaf/20 rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs">
              Pure Veg
            </span>
          )}
          {restaurant.vegetarianStatus === 'serves-vegetarian' && (
            <span className="bg-leaf-soft/95 text-leaf border-leaf/20 rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs">
              Veg Options
            </span>
          )}
        </div>

        {restaurant.openingHours?.openNow !== null &&
          restaurant.openingHours?.openNow !== undefined && (
            <span
              className={`pointer-events-none absolute top-3 right-3 rounded-full border px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-xs ${
                restaurant.openingHours.openNow
                  ? 'bg-leaf-soft/95 text-leaf border-leaf/20'
                  : 'bg-surface/95 text-charcoal-soft border-border'
              }`}
            >
              {restaurant.openingHours.openNow ? 'Open now' : 'Closed'}
            </span>
          )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-charcoal group-hover:text-accent text-lg leading-snug font-bold transition-colors">
            <Link to={detailsPath} className="after:absolute after:inset-0 focus:outline-none">
              {restaurant.name}
            </Link>
          </h3>
          {restaurant.priceLevel && (
            <span className="text-muted shrink-0 text-xs font-semibold">
              {restaurant.priceLevel}
            </span>
          )}
        </div>

        <div className="mt-2">
          <RatingBadge rating={restaurant.rating} reviewCount={restaurant.userRatingCount} />
        </div>

        {showRankScore &&
          typeof restaurant.rankingScore === 'number' &&
          Number.isFinite(restaurant.rankingScore) && (
            <p className="text-charcoal-soft mt-1.5 text-[11px] font-medium">
              Weighted rank score:{' '}
              <span className="text-accent font-bold">{restaurant.rankingScore.toFixed(2)}</span>
              <span className="text-muted"> (m = 50)</span>
            </p>
          )}

        <p className="text-charcoal-soft mt-3 text-sm font-medium">{cuisineLabel}</p>

        <div className="text-muted mt-1.5 flex items-start gap-1.5 text-xs">
          <MapPin className="text-accent mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="line-clamp-2">{locationLabel}</span>
        </div>

        <div className="relative z-10 mt-auto flex items-center gap-2 pt-4">
          <Link
            to={detailsPath}
            className="border-accent text-accent hover:bg-accent inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors hover:text-white"
          >
            <span>View Details</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              aria-label={`Get Google Maps directions to ${restaurant.name}`}
              title="Open in Google Maps"
              className="border-border bg-surface text-charcoal-soft hover:border-accent hover:text-accent inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border transition-colors"
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
