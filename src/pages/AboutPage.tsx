import { ArrowRight, Database, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { GoogleAttribution } from '../components/GoogleAttribution';
import { useRestaurants } from '../hooks/useRestaurants';

export function AboutPage() {
  const { meta } = useRestaurants();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-accent text-xs font-bold tracking-wider uppercase">
        About Amalapuram Food Finder
      </p>
      <h1 className="text-charcoal mt-2 text-3xl font-bold sm:text-5xl">
        Live restaurant discovery built exclusively for Amalapuram
      </h1>
      <p className="text-charcoal-soft mt-5 max-w-3xl text-base leading-relaxed sm:text-lg">
        Amalapuram Food Finder uses the official Google Places API (New) through a secure backend
        proxy so residents and visitors in Amalapuram, Andhra Pradesh can discover local dining,
        compare live ratings, and navigate directly to restaurants.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="border-border bg-surface rounded-2xl border p-6 shadow-[var(--shadow-card)]">
          <MapPin className="text-accent h-6 w-6" aria-hidden="true" />
          <h2 className="text-charcoal mt-4 text-lg font-bold">Amalapuram Only</h2>
          <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
            Every result is deduplicated by Google Place ID and validated against address components
            and Amalapuram coordinates to exclude nearby towns.
          </p>
        </div>

        <div className="border-border bg-surface rounded-2xl border p-6 shadow-[var(--shadow-card)]">
          <ShieldCheck className="text-accent h-6 w-6" aria-hidden="true" />
          <h2 className="text-charcoal mt-4 text-lg font-bold">Zero Fake Data</h2>
          <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
            Sample listings and generated food images have been completely removed. Unavailable
            fields always display &ldquo;Not available&rdquo;.
          </p>
        </div>

        <div className="border-border bg-surface rounded-2xl border p-6 shadow-[var(--shadow-card)]">
          <Lock className="text-accent h-6 w-6" aria-hidden="true" />
          <h2 className="text-charcoal mt-4 text-lg font-bold">Backend-Only API Key</h2>
          <p className="text-charcoal-soft mt-2 text-sm leading-relaxed">
            Your Google Places Web Service key lives solely in the server environment — never
            bundled into browser JavaScript or Git.
          </p>
        </div>
      </div>

      <section
        id="api-setup"
        className="border-accent-border bg-accent-soft/65 mt-12 scroll-mt-24 rounded-3xl border p-7 sm:p-9"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-charcoal flex items-center gap-2 text-2xl font-bold">
            <Database className="text-accent h-6 w-6" aria-hidden="true" />
            <span>Google Places API (New) Setup &amp; Coverage Limitations</span>
          </h2>
          <GoogleAttribution />
        </div>

        <div className="text-charcoal-soft mt-4 space-y-3 text-sm leading-relaxed sm:text-base">
          <p>
            <strong className="text-charcoal">Coverage limitation:</strong>{' '}
            {meta?.coverageNote ??
              'Listings are fetched through multiple Amalapuram-focused Text Search (New) and Nearby Search (New) queries, deduplicated by Place ID, and filtered using Google address components plus an approximate coordinate bounding box. Because an authoritative municipal GIS boundary polygon is not configured, this is not guaranteed to be a complete list of every restaurant inside Amalapuram municipal limits.'}
          </p>

          <p>
            <strong className="text-charcoal">Google Cloud requirements:</strong> Enable{' '}
            <code className="text-charcoal font-semibold">Places API (New)</code> in Google Cloud
            Console with an active billing account, create a restricted server API key, and set{' '}
            <code className="text-charcoal font-semibold">GOOGLE_PLACES_API_KEY</code> inside your
            local <code className="text-charcoal font-semibold">.env</code> file (based on{' '}
            <code className="text-charcoal font-semibold">.env.example</code>).
          </p>

          <p>
            <strong className="text-charcoal">Freshness &amp; caching:</strong> The backend caches
            responses briefly in memory (default 10 minutes) to limit redundant quota usage while
            avoiding permanent storage of Google ratings, reviews, or photos.
          </p>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          to="/explore"
          className="bg-accent hover:bg-accent-hover inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors"
        >
          <span>Explore Restaurants</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/top-rated"
          className="border-border bg-surface text-charcoal hover:border-accent hover:text-accent inline-flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold transition-colors"
        >
          <span>View Top Rated</span>
        </Link>
      </div>
    </div>
  );
}
