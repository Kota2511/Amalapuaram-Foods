import { ExternalLink, MapPin, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router';
import { GoogleAttribution } from './GoogleAttribution';

export function Footer() {
  return (
    <footer className="border-border bg-charcoal text-cream border-t">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="bg-accent flex h-10 w-10 items-center justify-center rounded-xl text-white">
                <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-display text-xl font-bold text-white">
                Amalapuram Food Finder
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
              A dedicated restaurant discovery platform exclusively for Amalapuram, Andhra Pradesh —
              powered by live Google Places API (New) data via a secure backend proxy.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-white/70">
              <MapPin className="text-accent h-3.5 w-3.5" aria-hidden="true" />
              <span>Amalapuram, Dr. B.R. Ambedkar Konaseema District, AP</span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-xs font-bold tracking-wider text-white/60 uppercase">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-white/80 transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/explore" className="text-white/80 transition-colors hover:text-white">
                  Explore Restaurants
                </Link>
              </li>
              <li>
                <Link to="/top-rated" className="text-white/80 transition-colors hover:text-white">
                  Top Rated
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-white/80 transition-colors hover:text-white">
                  About
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-sans text-xs font-bold tracking-wider text-white/60 uppercase">
              Search Cuisines
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/explore?category=Biryani"
                  className="text-white/80 transition-colors hover:text-white"
                >
                  Biryani
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?category=Andhra"
                  className="text-white/80 transition-colors hover:text-white"
                >
                  Andhra
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?category=South+Indian"
                  className="text-white/80 transition-colors hover:text-white"
                >
                  South Indian
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?category=Cafes"
                  className="text-white/80 transition-colors hover:text-white"
                >
                  Cafes
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-sans text-xs font-bold tracking-wider text-white/60 uppercase">
              Data Source &amp; Limits
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-white/70">
              No fake or sample restaurant data is displayed. Results depend on live Google Places
              API (New) coverage and approximate town bounds validation.
            </p>
            <div className="mt-3">
              <GoogleAttribution className="text-white/75" />
            </div>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Restaurants+in+Amalapuram+Andhra+Pradesh"
              target="_blank"
              rel="noreferrer"
              className="text-accent mt-3 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
            >
              <span>Browse Amalapuram on Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/12 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Amalapuram Food Finder. Built for Amalapuram, AP.</p>
          <Link to="/about#api-setup" className="transition-colors hover:text-white">
            API Setup &amp; Coverage Limitations
          </Link>
        </div>
      </div>
    </footer>
  );
}
