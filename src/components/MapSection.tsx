import { ArrowRight, Compass, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import type { MapBounds, Restaurant } from '../types/restaurant';
import {
  getDirectionsUrl,
  getRestaurantLocationLabel,
  projectToMapPercent,
} from '../utils/restaurantFilters';
import { GoogleAttribution } from './GoogleAttribution';
import { RatingBadge } from './RatingBadge';
import { RestaurantImage } from './RestaurantImage';

interface MapSectionProps {
  restaurants: Restaurant[];
  bounds?: MapBounds;
}

const DEFAULT_BOUNDS: MapBounds = {
  minLat: 16.545,
  maxLat: 16.612,
  minLng: 81.97,
  maxLng: 82.045,
};

export function MapSection({ restaurants, bounds = DEFAULT_BOUNDS }: MapSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(restaurants[0]?.placeId ?? '');

  const selectedRestaurant =
    restaurants.find((item) => item.placeId === selectedId) ?? restaurants[0] ?? null;

  const directionsUrl = selectedRestaurant ? getDirectionsUrl(selectedRestaurant) : null;

  return (
    <section id="map-preview" aria-labelledby="map-section-heading" className="py-14 sm:py-18">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-accent text-xs font-bold tracking-wider uppercase">
              Location Explorer
            </p>
            <h2
              id="map-section-heading"
              className="text-charcoal mt-1 text-3xl font-bold sm:text-4xl"
            >
              Explore Amalapuram on the Map
            </h2>
            <p className="text-charcoal-soft mt-2 max-w-2xl text-sm leading-relaxed sm:text-base">
              Pins are plotted from real latitude and longitude returned by Google Places API (New)
              within Amalapuram&apos;s approximate town bounds. Interactive Google Maps JS tiles
              require a separate browser-restricted Maps JavaScript API key.
            </p>
          </div>

          <span className="border-border bg-surface text-charcoal-soft inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold">
            <Compass className="text-accent h-3.5 w-3.5" aria-hidden="true" />
            <span>16.5787° N, 82.0061° E</span>
          </span>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="border-border bg-cream-deep relative min-h-96 overflow-hidden rounded-3xl border shadow-[var(--shadow-card)] lg:col-span-8">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 800 500"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <pattern id="map-grid" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#dfd5c7" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="800" height="500" fill="#efe7da" />
              <rect width="800" height="500" fill="url(#map-grid)" />
              <circle cx="400" cy="250" r="95" fill="#e85d04" fillOpacity="0.06" />
              <circle
                cx="400"
                cy="250"
                r="95"
                fill="none"
                stroke="#e85d04"
                strokeOpacity="0.22"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <text
                x="400"
                y="256"
                textAnchor="middle"
                fill="#766c62"
                fontSize="13"
                fontWeight="700"
                letterSpacing="2"
              >
                AMALAPURAM
              </text>
            </svg>

            <div className="bg-surface/92 border-border absolute top-4 left-4 z-10 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold text-charcoal shadow-xs backdrop-blur-xs">
              <span className="bg-accent h-2 w-2 rounded-full" aria-hidden="true" />
              <span>Coordinate Preview · {restaurants.length} live pins</span>
            </div>

            {restaurants.map((restaurant) => {
              const isSelected = selectedRestaurant?.placeId === restaurant.placeId;
              const position = projectToMapPercent(
                restaurant.latitude,
                restaurant.longitude,
                bounds,
              );

              return (
                <button
                  key={restaurant.placeId}
                  type="button"
                  onClick={() => setSelectedId(restaurant.placeId)}
                  aria-label={`Select ${restaurant.name}`}
                  aria-pressed={isSelected}
                  style={{ left: `${position.x}%`, top: `${position.y}%` }}
                  className={`absolute z-20 -translate-x-1/2 -translate-y-full transition-transform ${
                    isSelected ? 'z-30 scale-115' : 'hover:scale-110'
                  }`}
                >
                  <span
                    className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-bold shadow-md transition-colors ${
                      isSelected
                        ? 'border-charcoal bg-accent text-white'
                        : 'border-border bg-surface text-charcoal hover:border-accent'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden max-w-28 truncate sm:inline">{restaurant.name}</span>
                  </span>
                </button>
              );
            })}

            <div className="bg-surface/92 border-border absolute right-4 bottom-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs backdrop-blur-xs">
              <GoogleAttribution />
              <a
                href="https://www.google.com/maps/search/?api=1&query=Restaurants+in+Amalapuram%2C+Andhra+Pradesh"
                target="_blank"
                rel="noreferrer"
                className="text-accent hover:text-accent-hover inline-flex items-center gap-1 font-semibold"
              >
                <span>Open Amalapuram in Google Maps</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="border-border bg-surface flex flex-col rounded-3xl border p-6 shadow-[var(--shadow-card)] lg:col-span-4">
            {selectedRestaurant ? (
              <>
                <div className="bg-cream-deep aspect-16/10 overflow-hidden rounded-2xl">
                  <RestaurantImage
                    photo={selectedRestaurant.photos[0]}
                    alt={selectedRestaurant.name}
                  />
                </div>

                <h3 className="text-charcoal mt-4 text-xl leading-snug font-bold">
                  {selectedRestaurant.name}
                </h3>

                <div className="mt-2">
                  <RatingBadge
                    rating={selectedRestaurant.rating}
                    reviewCount={selectedRestaurant.userRatingCount}
                  />
                </div>

                <p className="text-charcoal-soft mt-3 text-sm">
                  {selectedRestaurant.categories.length > 0
                    ? selectedRestaurant.categories.join(' · ')
                    : (selectedRestaurant.primaryTypeDisplayName ?? 'Not available')}
                </p>

                <div className="text-muted mt-2 flex items-start gap-2 text-xs leading-relaxed">
                  <MapPin className="text-accent mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {selectedRestaurant.formattedAddress ??
                      getRestaurantLocationLabel(selectedRestaurant)}
                  </span>
                </div>

                <p className="text-muted mt-2 text-[11px]">
                  Coordinates: {selectedRestaurant.latitude.toFixed(5)},{' '}
                  {selectedRestaurant.longitude.toFixed(5)}
                </p>

                <div className="mt-auto flex flex-col gap-2.5 pt-5">
                  <Link
                    to={`/restaurants/${encodeURIComponent(selectedRestaurant.placeId)}`}
                    className="bg-accent hover:bg-accent-hover inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                  >
                    <span>View Details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {directionsUrl ? (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="border-border text-charcoal hover:border-accent hover:text-accent inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
                    >
                      <Navigation className="h-4 w-4" aria-hidden="true" />
                      <span>Navigate in Google Maps</span>
                    </a>
                  ) : (
                    <span className="border-border text-muted inline-flex w-full items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-medium">
                      Directions not available
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-muted text-sm">No verified Amalapuram locations to preview.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
