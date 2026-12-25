import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="text-accent text-xs font-bold tracking-wider uppercase">404</p>
      <h1 className="text-charcoal mt-2 text-3xl font-bold sm:text-4xl">Page not found</h1>
      <p className="text-charcoal-soft mt-3 text-sm sm:text-base">
        The page you requested isn&apos;t available. Return home to explore Amalapuram restaurants.
      </p>
      <Link
        to="/"
        className="bg-accent hover:bg-accent-hover mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>
    </div>
  );
}
