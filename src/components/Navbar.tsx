import { Menu, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { useCart } from '../hooks/useCart';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Explore Restaurants', end: false },
  { to: '/top-rated', label: 'Top Rated', end: false },
  { to: '/about', label: 'About', end: false },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalQuantity, openDrawer } = useCart();

  const linkClasses = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-accent-soft text-accent font-semibold'
        : 'text-charcoal-soft hover:text-charcoal hover:bg-cream-deep'
    }`;

  return (
    <header className="border-border/80 bg-cream/90 sticky top-0 z-40 border-b backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="group flex shrink-0 items-center gap-2.5"
        >
          <span className="bg-accent group-hover:bg-accent-hover flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm transition-colors">
            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="font-display text-charcoal block text-lg font-bold tracking-tight sm:text-xl">
              Amalapuram Food Finder
            </span>
            <span className="text-muted hidden text-[11px] font-medium tracking-wide uppercase sm:block">
              Local Dining Guide · AP
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClasses}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open cart with ${totalQuantity} items`}
            className="border-border bg-surface text-charcoal hover:border-accent hover:text-accent relative inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold shadow-xs transition-colors"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            {totalQuantity > 0 && (
              <span className="bg-accent inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white">
                {totalQuantity}
              </span>
            )}
          </button>

          <Link
            to="/explore"
            className="bg-accent hover:bg-accent-hover inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors"
          >
            Find Food
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open cart with ${totalQuantity} items`}
            className="border-border bg-surface text-charcoal hover:bg-cream-deep relative inline-flex h-10 w-10 items-center justify-center rounded-xl border"
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            {totalQuantity > 0 && (
              <span className="bg-accent absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white">
                {totalQuantity}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="border-border bg-surface text-charcoal hover:bg-cream-deep inline-flex h-10 w-10 items-center justify-center rounded-xl border"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-border bg-cream border-t px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-accent-soft text-accent font-semibold'
                      : 'text-charcoal-soft hover:bg-cream-deep hover:text-charcoal'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/checkout"
              onClick={() => setMobileOpen(false)}
              className="border-border bg-surface text-charcoal hover:bg-cream-deep mt-1 inline-flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <span>Checkout</span>
              {totalQuantity > 0 && (
                <span className="bg-accent rounded-full px-2 py-0.5 text-xs font-bold text-white">
                  {totalQuantity}
                </span>
              )}
            </Link>
            <Link
              to="/explore"
              onClick={() => setMobileOpen(false)}
              className="bg-accent hover:bg-accent-hover mt-1 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Find Food in Amalapuram
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
