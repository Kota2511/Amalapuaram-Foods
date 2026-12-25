import { ExternalLink, ImageOff } from 'lucide-react';
import { useState } from 'react';
import type { PlacePhoto } from '../types/restaurant';

interface RestaurantImageProps {
  photo: PlacePhoto | undefined;
  alt: string;
  className?: string;
  showAttribution?: boolean;
  loading?: 'lazy' | 'eager';
  googleMapsPhotosUri?: string | null;
}

export function RestaurantImage({
  photo,
  alt,
  className = '',
  showAttribution = true,
  loading = 'lazy',
  googleMapsPhotosUri = null,
}: RestaurantImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasFailed = Boolean(photo && failedUrl === photo.proxyUrl);

  if (!photo || hasFailed) {
    return (
      <div
        className={`bg-cream-deep text-muted flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center ${className}`}
      >
        <ImageOff className="h-7 w-7 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium">No photo available</span>
        {googleMapsPhotosUri && (
          <a
            href={googleMapsPhotosUri}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
            className="text-accent hover:text-accent-hover pointer-events-auto relative z-10 inline-flex items-center gap-1 text-[11px] font-semibold underline decoration-current/40 underline-offset-2"
          >
            <span>View on Google Maps</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    );
  }

  const firstAuthor = photo.authorAttributions[0] ?? null;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={photo.proxyUrl}
        alt={alt}
        loading={loading}
        onError={() => setFailedUrl(photo.proxyUrl)}
        className={`h-full w-full object-cover ${className}`}
      />
      {showAttribution && firstAuthor && (
        <div className="absolute right-2 bottom-2 max-w-[85%] truncate rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
          Photo:{' '}
          {firstAuthor.uri ? (
            <a
              href={firstAuthor.uri}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="underline decoration-white/60 underline-offset-2 hover:text-white"
            >
              {firstAuthor.displayName}
            </a>
          ) : (
            <span>{firstAuthor.displayName}</span>
          )}
        </div>
      )}
    </div>
  );
}
