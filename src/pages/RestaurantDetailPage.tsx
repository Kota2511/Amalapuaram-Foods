import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Leaf,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ApiErrorState } from '../components/ApiErrorState';
import { GoogleAttribution } from '../components/GoogleAttribution';
import { MenuSection } from '../components/MenuSection';
import { RatingBadge } from '../components/RatingBadge';
import { RestaurantImage } from '../components/RestaurantImage';
import { useRestaurantDetails } from '../hooks/useRestaurantDetails';
import { useRestaurantMenu } from '../hooks/useRestaurantMenu';
import type { RestaurantOrderingConfig } from '../types/ordering';
import { formatFetchedTimestamp, getDirectionsUrl } from '../utils/restaurantFilters';

export function RestaurantDetailPage() {
  const { placeId } = useParams();
  const decodedPlaceId = placeId ? decodeURIComponent(placeId) : undefined;
  const { restaurant, fetchedAt, isLoading, error, reload } = useRestaurantDetails(decodedPlaceId);
  const { ordering: fetchedOrdering, isLoading: isMenuLoading } = useRestaurantMenu(decodedPlaceId);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="skeleton-shimmer h-5 w-40 rounded-md" />
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="skeleton-shimmer aspect-16/10 rounded-3xl lg:col-span-7" />
          <div className="skeleton-shimmer h-96 rounded-3xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Link
          to="/explore"
          className="text-charcoal-soft hover:text-accent inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Explore</span>
        </Link>
        <div className="mt-6">
          <ApiErrorState
            error={
              error ?? {
                code: 'PLACE_NOT_FOUND',
                message: 'Restaurant details are not available.',
                status: 404,
              }
            }
            onRetry={reload}
          />
        </div>
      </div>
    );
  }

  const photos = restaurant.photos;
  const selectedPhoto = photos[activePhotoIndex] ?? photos[0];
  const address = restaurant.formattedAddress ?? restaurant.shortAddress ?? 'Not available';
  const directionsUrl = getDirectionsUrl(restaurant);
  const fetchedLabel = formatFetchedTimestamp(fetchedAt);

  const vegLabel =
    restaurant.vegetarianStatus === 'vegetarian-only'
      ? 'Pure Vegetarian'
      : restaurant.vegetarianStatus === 'serves-vegetarian'
        ? 'Serves Vegetarian Food'
        : 'Unknown';

  const handleCopyAddress = async () => {
    if (address === 'Not available') return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/explore"
          className="text-charcoal-soft hover:text-accent inline-flex items-center gap-1.5 text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to restaurants</span>
        </Link>
        <GoogleAttribution />
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="border-border bg-surface overflow-hidden rounded-3xl border p-2.5 shadow-[var(--shadow-card)]">
            <div className="bg-cream-deep relative aspect-16/10 overflow-hidden rounded-2xl">
              <RestaurantImage
                photo={selectedPhoto}
                alt={selectedPhoto ? restaurant.name : `${restaurant.name} — no photo available`}
                loading="eager"
                showAttribution
                googleMapsPhotosUri={restaurant.googleMapsLinks?.photosUri ?? null}
              />
            </div>
          </div>

          {photos.length > 1 && (
            <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-1">
              {photos.map((photo, index) => (
                <button
                  key={photo.photoId}
                  type="button"
                  onClick={() => setActivePhotoIndex(index)}
                  aria-label={`View photo ${index + 1} of ${restaurant.name}`}
                  aria-pressed={index === activePhotoIndex}
                  className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    index === activePhotoIndex
                      ? 'border-accent shadow-md'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <RestaurantImage
                    photo={photo}
                    alt={`${restaurant.name} photo ${index + 1}`}
                    showAttribution={false}
                  />
                </button>
              ))}
            </div>
          )}

          {selectedPhoto && selectedPhoto.authorAttributions.length > 0 && (
            <p className="text-muted mt-3 text-xs">
              Photo credit:{' '}
              {selectedPhoto.authorAttributions.map((author, idx) => (
                <span key={`${author.displayName}-${idx}`}>
                  {idx > 0 ? ', ' : ''}
                  {author.uri ? (
                    <a
                      href={author.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:underline"
                    >
                      {author.displayName}
                    </a>
                  ) : (
                    author.displayName
                  )}
                </span>
              ))}
            </p>
          )}

          {restaurant.editorialSummary && (
            <div className="mt-8">
              <h2 className="text-charcoal text-2xl font-bold">Overview</h2>
              <p className="text-charcoal-soft mt-3 text-sm leading-relaxed sm:text-base">
                {restaurant.editorialSummary}
              </p>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-charcoal text-2xl font-bold">Opening Hours</h2>
            {restaurant.openingHours && restaurant.openingHours.weekdayDescriptions.length > 0 ? (
              <ul className="border-border bg-surface divide-border/70 mt-4 divide-y rounded-2xl border p-4 text-sm shadow-[var(--shadow-card)]">
                {restaurant.openingHours.weekdayDescriptions.map((line) => (
                  <li key={line} className="text-charcoal-soft py-2 first:pt-0 last:pb-0">
                    {line}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted mt-2 text-sm">Not available</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="border-border bg-surface rounded-3xl border p-6 shadow-[var(--shadow-card)] sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              {restaurant.priceLevel && (
                <span className="bg-cream-deep text-charcoal-soft rounded-full px-3 py-1 text-xs font-semibold">
                  {restaurant.priceLevel}
                </span>
              )}
              {restaurant.openingHours?.openNow !== null &&
                restaurant.openingHours?.openNow !== undefined && (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      restaurant.openingHours.openNow
                        ? 'bg-leaf-soft text-leaf'
                        : 'bg-cream-deep text-charcoal-soft'
                    }`}
                  >
                    {restaurant.openingHours.openNow ? 'Open now' : 'Closed now'}
                  </span>
                )}
            </div>

            <h1 className="text-charcoal mt-4 text-3xl leading-tight font-bold">
              {restaurant.name}
            </h1>

            <p className="text-charcoal-soft mt-2 text-sm font-medium">
              {restaurant.categories.length > 0
                ? restaurant.categories.join(' · ')
                : (restaurant.primaryTypeDisplayName ?? 'Not available')}
            </p>

            <div className="mt-4">
              <RatingBadge
                rating={restaurant.rating}
                reviewCount={restaurant.userRatingCount}
                size="md"
              />
            </div>

            <hr className="border-border my-6" />

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Leaf className="text-accent mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-charcoal font-semibold">Vegetarian Status</p>
                  <p className="text-charcoal-soft mt-0.5">{vegLabel}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="text-accent mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-charcoal font-semibold">Address</p>
                  <p className="text-charcoal-soft mt-0.5 leading-relaxed">{address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="text-accent mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-charcoal font-semibold">Phone</p>
                  {restaurant.phoneNumber ? (
                    <a
                      href={`tel:${restaurant.phoneNumber}`}
                      className="text-accent hover:text-accent-hover mt-0.5 inline-block font-medium"
                    >
                      {restaurant.phoneNumber}
                    </a>
                  ) : (
                    <p className="text-muted mt-0.5">Not available</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="text-accent mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-charcoal font-semibold">Coordinates</p>
                  <p className="text-charcoal-soft mt-0.5">
                    {restaurant.latitude.toFixed(5)}, {restaurant.longitude.toFixed(5)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe className="text-accent mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-charcoal font-semibold">Website</p>
                  {restaurant.websiteUri ? (
                    <a
                      href={restaurant.websiteUri}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:text-accent-hover mt-0.5 inline-flex items-center gap-1 font-medium"
                    >
                      <span>Visit website</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="text-muted mt-0.5">Not available</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3">
              {directionsUrl ? (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-accent hover:bg-accent-hover inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-colors"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  <span>Open in Google Maps</span>
                </a>
              ) : (
                <span className="border-border text-muted inline-flex w-full items-center justify-center rounded-xl border px-4 py-3 text-sm font-medium">
                  Google Maps URL not available
                </span>
              )}

              {restaurant.googleMapsLinks?.reviewsUri && (
                <a
                  href={restaurant.googleMapsLinks.reviewsUri}
                  target="_blank"
                  rel="noreferrer"
                  className="border-border text-charcoal hover:border-accent hover:text-accent inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>View Reviews on Google Maps</span>
                </a>
              )}

              {address !== 'Not available' && (
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="border-border text-charcoal hover:border-accent hover:text-accent inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="text-leaf h-4 w-4" aria-hidden="true" />
                      <span className="text-leaf">Address Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="text-muted mt-5 text-xs leading-relaxed">
              Source: Google Places API (New){fetchedLabel ? ` · Fetched ${fetchedLabel}` : ''}.
              Place ID: <span className="font-mono text-[11px]">{restaurant.placeId}</span>.
            </p>
          </div>
        </div>
      </div>

      <MenuSection
        placeId={restaurant.placeId}
        restaurantName={restaurant.name}
        ordering={
          fetchedOrdering ??
          (restaurant.ordering && 'menu' in restaurant.ordering
            ? (restaurant.ordering as RestaurantOrderingConfig)
            : undefined)
        }
        restaurant={restaurant}
        isLoading={isMenuLoading}
      />
    </div>
  );
}
