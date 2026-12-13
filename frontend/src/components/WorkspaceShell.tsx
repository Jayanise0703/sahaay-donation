import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Route,
  Siren,
  Sun,
  Truck,
  UserCircle,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Disaster, User } from '../types/donum';
import type { AppRoute } from './Navbar';

interface WorkspaceShellProps {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  goBack?: () => void;
  goForward?: () => void;
  user: User;
  activeDisaster: Disaster | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const ROUTE_TITLES: Array<{ match: (r: AppRoute) => boolean; title: string }> = [
  { match: (r) => r === '/admin', title: 'Operations Control' },
  { match: (r) => r === '/donor', title: 'Donor Workspace' },
  { match: (r) => r === '/trail', title: 'Impact Trail' },
  { match: (r) => r === '/volunteer', title: 'Field Dispatch' },
  { match: (r) => r === '/atlas', title: 'Relief Atlas' },
  { match: (r) => r === '/campaigns', title: 'Campaigns' },
  { match: (r) => r.startsWith('/campaign/'), title: 'Campaign Details' },
  { match: (r) => r === '/disasters', title: 'Emergency Incidents' },
  { match: (r) => r.startsWith('/incident/'), title: 'Incident Command' },
  { match: (r) => r === '/profile', title: 'Account Profile' },
];

export function WorkspaceShell({
  route,
  navigate,
  canGoBack = false,
  canGoForward = false,
  goBack,
  goForward,
  user,
  activeDisaster,
  theme,
  onToggleTheme,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinks: Array<{ label: string; to: AppRoute; icon: typeof LayoutDashboard; matchPrefix?: string }> =
    user.role === 'Admin'
      ? [
          { label: 'Control Center', to: '/admin', icon: LayoutDashboard },
          { label: 'Relief Atlas', to: '/atlas', icon: Compass },
          { label: 'Campaigns', to: '/campaigns', icon: Globe, matchPrefix: '/campaign/' },
          { label: 'Incidents', to: '/disasters', icon: Siren, matchPrefix: '/incident/' },
          { label: 'Profile', to: '/profile', icon: UserCircle },
        ]
      : user.role === 'Volunteer'
      ? [
          { label: 'Field Dispatch', to: '/volunteer', icon: Truck },
          { label: 'Relief Atlas', to: '/atlas', icon: Compass },
          { label: 'Incidents', to: '/disasters', icon: Siren, matchPrefix: '/incident/' },
          { label: 'Campaigns', to: '/campaigns', icon: Globe, matchPrefix: '/campaign/' },
          { label: 'Profile', to: '/profile', icon: UserCircle },
        ]
      : [
          { label: 'Donor Workspace', to: '/donor', icon: LayoutDashboard },
          { label: 'Impact Trail', to: '/trail', icon: Route },
          { label: 'Relief Atlas', to: '/atlas', icon: Compass },
          { label: 'Campaigns', to: '/campaigns', icon: Globe, matchPrefix: '/campaign/' },
          { label: 'Incidents', to: '/disasters', icon: Siren, matchPrefix: '/incident/' },
          { label: 'Profile', to: '/profile', icon: UserCircle },
        ];

  const currentTitle = ROUTE_TITLES.find((t) => t.match(route))?.title ?? 'Workspace';

  const handleNav = (to: AppRoute) => {
    setDrawerOpen(false);
    navigate(to);
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#0f0f0f] p-5 text-white">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="font-display text-2xl font-bold tracking-tight text-white"
          >
            Sahaay<span className="text-[#ff8259]">.</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="rounded-full p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-7 space-y-1.5" aria-label="Workspace navigation">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = route === item.to || (item.matchPrefix ? route.startsWith(item.matchPrefix) : false);
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleNav(item.to)}
                className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all whitespace-nowrap"
                style={{
                  backgroundColor: active ? '#8a1220' : 'transparent',
                  color: active ? '#ffffff' : 'rgba(255,255,255,0.68)',
                  boxShadow: active ? '0 8px 20px rgba(138, 18, 32, 0.35)' : 'none',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {activeDisaster && activeDisaster.status === 'Active' && (
          <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.05] p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffb4ba]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#ff8259]" />
              Active Incident
            </div>
            <div className="mt-1.5 text-xs font-semibold leading-snug text-white">
              {activeDisaster.name}
            </div>
            <button
              type="button"
              onClick={() => handleNav(`/incident/${activeDisaster.disasterId}`)}
              className="mt-2.5 text-xs font-semibold text-[#ff8259] hover:underline"
            >
              Open command room
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-white/10 pt-4">
        <div className="px-2 pb-3">
          <div className="truncate text-sm font-bold text-white">{user.fullName}</div>
          <div className="font-mono text-[11px] text-white/55">
            {user.role} · @{user.username}
          </div>
        </div>

        <div className="space-y-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-xs font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#fbbf24]" /> : <Moon className="h-4 w-4 text-[#ffb4ba]" />}
            <span>{theme === 'dark' ? 'Switch to light' : 'Switch to dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-xs font-semibold text-[#ffb4ba] transition-colors hover:bg-[#8a1220]/40 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  const quickActionRoute: AppRoute =
    user.role === 'Admin' ? '/disasters' : user.role === 'Volunteer' ? '/atlas' : '/trail';
  const quickActionLabel =
    user.role === 'Admin' ? 'Incidents' : user.role === 'Volunteer' ? 'Relief Atlas' : 'Impact Trail';

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--parchment)' }}>
      <aside className="hidden w-[264px] shrink-0 border-r border-white/10 bg-[#0f0f0f] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarBody}</div>
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-white/10 bg-[#0f0f0f]">
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#0f0f0f]/95 px-4 text-white backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {goBack && goForward && (
              <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Page navigation">
                <button
                  type="button"
                  onClick={goBack}
                  disabled={!canGoBack}
                  title="Previous page"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={goForward}
                  disabled={!canGoForward}
                  title="Next page"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm truncate">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="font-medium text-white/65 hover:text-white hover:underline"
              >
                Sahaay
              </button>
              <span className="text-white/35">/</span>
              <span className="font-display text-base font-bold truncate text-white">{currentTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate(quickActionRoute)}
              className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#141210] shadow-md transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
            >
              {quickActionLabel}
            </button>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
