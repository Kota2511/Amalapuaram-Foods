import { MapPinned, Navigation, Star } from 'lucide-react';

const REASONS = [
  {
    icon: MapPinned,
    title: 'Local Restaurant Discovery',
    description:
      'Built exclusively for Amalapuram, strictly validating address components and coordinates to keep nearby towns out of your results.',
  },
  {
    icon: Star,
    title: 'Customer Rating Comparison',
    description:
      'Compare live Google ratings and review counts side by side. Missing ratings are shown as Not available — never guessed or scored as zero.',
  },
  {
    icon: Navigation,
    title: 'Easy Location Navigation',
    description:
      'Open Google Maps directions directly from every restaurant card and detail page using real place coordinates and Maps URLs.',
  },
];

export function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      aria-labelledby="why-choose-us-heading"
      className="border-border bg-cream-deep/65 border-y py-14 sm:py-18"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-accent text-xs font-bold tracking-wider uppercase">
            Made for Amalapuram
          </p>
          <h2
            id="why-choose-us-heading"
            className="text-charcoal mt-2 text-3xl font-bold sm:text-4xl"
          >
            Why Choose Us
          </h2>
          <p className="text-charcoal-soft mt-3 text-sm leading-relaxed sm:text-base">
            A focused dining directory powered directly by Google Places API (New) — built
            specifically for Amalapuram&apos;s food lovers.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="border-border bg-surface rounded-2xl border p-7 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="bg-accent-soft text-accent flex h-12 w-12 items-center justify-center rounded-xl">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-charcoal mt-5 text-xl font-bold">{title}</h3>
              <p className="text-charcoal-soft mt-2.5 text-sm leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
