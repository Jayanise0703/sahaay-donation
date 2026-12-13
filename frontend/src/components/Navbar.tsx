import { ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { User } from '../types/donum';

export type AppRoute =
  | '/'
  | '/campaigns'
  | `/campaign/${number}`
  | '/atlas'
  | '/login'
  | '/register'
  | '/donor'
  | '/trail'
  | '/volunteer'
  | '/admin'
  | '/disasters'
  | '/profile'
  | `/incident/${number}`;

interface NavbarProps {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  user: User | null;
  canGoBack?: boolean;
  canGoForward?: boolean;
  goBack?: () => void;
  goForward?: () => void;
}

export function Navbar({
  route,
  navigate,
  user,
  canGoBack = false,
  canGoForward = false,
  goBack,
  goForward,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const publicLinks: Array<{ label: string; to: AppRoute; matchPrefix?: string }> = [
    { label: 'Home', to: '/' },
    { label: 'Campaigns', to: '/campaigns', matchPrefix: '/campaign/' },
    { label: 'Relief Atlas', to: '/atlas' },
    {
      label: user ? 'Workspace' : 'Sign in',
      to: user ? (user.role === 'Admin' ? '/admin' : user.role === 'Volunteer' ? '/volunteer' : '/donor') : '/login',
    },
  ];

  const handleGo = (to: AppRoute) => {
    setMobileOpen(false);
    navigate(to);
  };

  const primaryTo: AppRoute = user
    ? user.role === 'Admin'
      ? '/admin'
      : user.role === 'Volunteer'
      ? '/volunteer'
      : '/donor'
    : '/register';

  const primaryLabel = user ? 'Open console' : 'Start donating';

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(15, 15, 15, 0.94)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark + Previous/Next page controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo('/')}
            className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus:outline-none"
          >
            Sahaay<span className="text-[#ff8259]">.</span>
          </button>

          {goBack && goForward && (
            <div className="flex items-center gap-1 border-l border-white/15 pl-3" role="group" aria-label="Page history">
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                title="Previous page"
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={!canGoForward}
                title="Next page"
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Zone 2: 4 single-line text links with sharp underline indicator */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          {publicLinks.map((item) => {
            const active = route === item.to || (item.matchPrefix ? route.startsWith(item.matchPrefix) : false);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleGo(item.to)}
                className="whitespace-nowrap shrink-0 py-1.5 text-sm font-medium transition-colors hover:text-white hover:underline underline-offset-8"
                style={{
                  color: active ? '#ffffff' : 'rgba(255, 255, 255, 0.72)',
                  textDecoration: active ? 'underline' : undefined,
                  textDecorationColor: '#ff8259',
                  textDecorationThickness: active ? '2px' : undefined,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 crisp primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo(primaryTo)}
            className="hidden items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full bg-white px-5 py-2 text-xs font-bold text-[#141210] shadow-md transition-transform hover:-translate-y-0.5 sm:inline-flex"
          >
            {primaryLabel}
            <ChevronRight className="h-3.5 w-3.5 text-[#8a1220]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#141414] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {publicLinks.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleGo(item.to)}
                className="rounded-xl px-3 py-2 text-left text-sm font-medium"
                style={{
                  color: route === item.to ? '#ff8259' : '#ffffff',
                  backgroundColor: route === item.to ? 'rgba(255, 130, 89, 0.14)' : 'transparent',
                }}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleGo(primaryTo)}
              className="mt-2 w-full rounded-full bg-white px-4 py-2.5 text-sm font-bold text-[#141210]"
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
