import { ImageOff } from 'lucide-react';
import { useState } from 'react';

interface FoodImageProps {
  src: string | null;
  alt: string;
  fallbackSrc: string;
  fallbackAlt: string;
  illustrative?: boolean;
}

export function FoodImage({
  src,
  alt,
  fallbackSrc,
  fallbackAlt,
  illustrative = false,
}: FoodImageProps) {
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const usingFallback = !src || failedUrls.has(src);
  const displayedSrc = usingFallback ? fallbackSrc : src;
  const displayedAlt = usingFallback ? fallbackAlt : alt;
  const imageUnavailable = failedUrls.has(displayedSrc);
  const isIllustrative = illustrative || usingFallback;

  return (
    <div className="bg-cream-deep relative aspect-16/10 overflow-hidden">
      {imageUnavailable ? (
        <div
          role="img"
          aria-label={fallbackAlt}
          className="text-muted flex h-full w-full flex-col items-center justify-center gap-2"
        >
          <ImageOff className="h-7 w-7 opacity-60" aria-hidden="true" />
          <span className="text-xs font-medium">Food image unavailable</span>
        </div>
      ) : (
        <img
          src={displayedSrc}
          alt={displayedAlt}
          loading="lazy"
          decoding="async"
          onError={() => {
            setFailedUrls((previous) => new Set(previous).add(displayedSrc));
          }}
          className="h-full w-full object-cover"
        />
      )}

      {isIllustrative && (
        <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white">
          Illustrative only
        </span>
      )}
    </div>
  );
}
