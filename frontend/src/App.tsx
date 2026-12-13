import { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './api/client';
import { DisasterBanner } from './components/DisasterBanner';
import { Footer } from './components/Footer';
import { Navbar, type AppRoute } from './components/Navbar';
import { WorkspaceShell } from './components/WorkspaceShell';
import { AdminDashboard } from './pages/AdminDashboard';
import { AtlasPage } from './pages/AtlasPage';
import { AuthPages } from './pages/AuthPages';
import { CampaignDetailPage } from './pages/CampaignDetailPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { DisastersPage } from './pages/DisastersPage';
import { DonorDashboard } from './pages/DonorDashboard';
import { IncidentDetailPage } from './pages/IncidentDetailPage';
import { LandingPage } from './pages/LandingPage';
import { ProfilePage } from './pages/ProfilePage';
import { TrailPage } from './pages/TrailPage';
import { VolunteerDashboard } from './pages/VolunteerDashboard';
import type { AdminStats, AtlasData, Campaign, Disaster, User } from './types/donum';

const THEME_KEY = 'sahaay_theme';

function parseRoute(pathname: string): AppRoute {
  if (pathname === '/campaigns') return '/campaigns';
  const campMatch = pathname.match(/^\/campaign\/(\d+)$/);
  if (campMatch) return `/campaign/${Number(campMatch[1])}` as AppRoute;
  if (pathname === '/atlas') return '/atlas';
  if (pathname === '/login') return '/login';
  if (pathname === '/register') return '/register';
  if (pathname === '/donor') return '/donor';
  if (pathname === '/trail') return '/trail';
  if (pathname === '/volunteer') return '/volunteer';
  if (pathname === '/admin') return '/admin';
  if (pathname === '/disasters') return '/disasters';
  if (pathname === '/profile') return '/profile';
  const match = pathname.match(/^\/incident\/(\d+)$/);
  if (match) return `/incident/${Number(match[1])}` as AppRoute;
  return '/';
}

function defaultRouteFor(user: User): AppRoute {
  if (user.role === 'Admin') return '/admin';
  if (user.role === 'Volunteer') return '/volunteer';
  return '/donor';
}

export default function App() {
  const [historyState, setHistoryState] = useState<{ stack: AppRoute[]; index: number }>(() => ({
    stack: [parseRoute(window.location.pathname)],
    index: 0,
  }));
  const route = historyState.stack[historyState.index];
  const canGoBack = historyState.index > 0;
  const canGoForward = historyState.index < historyState.stack.length - 1;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [atlas, setAtlas] = useState<AtlasData | null>(null);
  const [activeDisaster, setActiveDisaster] = useState<Disaster | null>(null);
  const [preselectedCampaignId, setPreselectedCampaignId] = useState<number | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const navigate = useCallback((to: AppRoute) => {
    setHistoryState((prev) => {
      if (prev.stack[prev.index] === to) return prev;
      const nextStack = [...prev.stack.slice(0, prev.index + 1), to];
      const nextIndex = nextStack.length - 1;
      if (window.location.pathname !== to) {
        window.history.pushState({ sahaayIdx: nextIndex }, '', to);
      }
      return { stack: nextStack, index: nextIndex };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index <= 0) return prev;
      const nextIndex = prev.index - 1;
      const target = prev.stack[nextIndex];
      if (window.location.pathname !== target) {
        window.history.replaceState({ sahaayIdx: nextIndex }, '', target);
      }
      return { stack: prev.stack, index: nextIndex };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goForward = useCallback(() => {
    setHistoryState((prev) => {
      if (prev.index >= prev.stack.length - 1) return prev;
      const nextIndex = prev.index + 1;
      const target = prev.stack[nextIndex];
      if (window.location.pathname !== target) {
        window.history.replaceState({ sahaayIdx: nextIndex }, '', target);
      }
      return { stack: prev.stack, index: nextIndex };
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = parseRoute(window.location.pathname);
      setHistoryState((prev) => {
        if (prev.index > 0 && prev.stack[prev.index - 1] === nextRoute) {
          return { ...prev, index: prev.index - 1 };
        }
        if (prev.index < prev.stack.length - 1 && prev.stack[prev.index + 1] === nextRoute) {
          return { ...prev, index: prev.index + 1 };
        }
        if (prev.stack[prev.index] === nextRoute) return prev;
        const nextStack = [...prev.stack.slice(0, prev.index + 1), nextRoute];
        return { stack: nextStack, index: nextStack.length - 1 };
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshPublic = useCallback(async () => {
    try {
      const overview = await api.getOverview();
      setCampaigns(overview.campaigns);
      setStats(overview.stats);
      setAtlas(overview.atlas);
      setActiveDisaster(overview.activeDisaster);
    } catch {
      // ignore transient overview errors
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await refreshPublic();
      if (getStoredToken()) {
        try {
          const me = await api.me();
          if (me.user) {
            setUser(me.user);
            setActiveDisaster(me.activeDisaster);
          } else {
            setStoredToken(null);
          }
        } catch {
          setStoredToken(null);
        }
      }
      setAuthReady(true);
    };
    init();
  }, [refreshPublic]);

  const handleAuthenticated = (token: string, nextUser: User) => {
    setStoredToken(token);
    setUser(nextUser);
    refreshPublic();
    if (preselectedCampaignId && (nextUser.role === 'Donor' || nextUser.role === 'Admin')) {
      navigate('/donor');
    } else {
      navigate(defaultRouteFor(nextUser));
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore logout error
    }
    setStoredToken(null);
    setUser(null);
    navigate('/');
  };

  const isPublicMarketingRoute =
    route === '/' ||
    route === '/login' ||
    route === '/register' ||
    (!user &&
      (route === '/campaigns' ||
        route.startsWith('/campaign/') ||
        route === '/atlas' ||
        route === '/disasters' ||
        route.startsWith('/incident/')));

  const renderContent = () => {
    if (!authReady) {
      return (
        <main className="mx-auto max-w-6xl px-4 py-20 text-center text-sm" style={{ color: 'var(--muted)' }}>
          Loading Sahaay...
        </main>
      );
    }

    if (route === '/') {
      return (
        <LandingPage
          campaigns={campaigns}
          stats={stats}
          atlas={atlas}
          user={user}
          navigate={navigate}
          onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
        />
      );
    }

    if (route === '/campaigns') {
      return (
        <CampaignsPage
          campaigns={campaigns}
          user={user}
          navigate={navigate}
          onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
        />
      );
    }

    if (route.startsWith('/campaign/')) {
      const campaignId = Number(route.replace('/campaign/', ''));
      return (
        <CampaignDetailPage
          campaignId={campaignId}
          campaigns={campaigns}
          atlas={atlas}
          user={user}
          navigate={navigate}
          goBack={goBack}
          goForward={goForward}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
        />
      );
    }

    if (route === '/atlas') {
      return <AtlasPage user={user} navigate={navigate} />;
    }

    if (route === '/login') {
      if (user) {
        return (
          <CampaignsPage
            campaigns={campaigns}
            user={user}
            navigate={navigate}
            onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
          />
        );
      }
      return <AuthPages mode="login" navigate={navigate} onAuthenticated={handleAuthenticated} />;
    }

    if (route === '/register') {
      if (user) {
        return (
          <CampaignsPage
            campaigns={campaigns}
            user={user}
            navigate={navigate}
            onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
          />
        );
      }
      return <AuthPages mode="register" navigate={navigate} onAuthenticated={handleAuthenticated} />;
    }

    if (route === '/disasters') {
      return <DisastersPage user={user} navigate={navigate} onDataChanged={refreshPublic} />;
    }

    if (route.startsWith('/incident/')) {
      const disasterId = Number(route.replace('/incident/', ''));
      return (
        <IncidentDetailPage
          disasterId={disasterId}
          user={user}
          navigate={navigate}
          goBack={goBack}
          goForward={goForward}
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          onDataChanged={refreshPublic}
        />
      );
    }

    if (!user) {
      return <AuthPages mode="login" navigate={navigate} onAuthenticated={handleAuthenticated} />;
    }

    if (route === '/donor') {
      if (user.role === 'Volunteer') {
        return <VolunteerDashboard user={user} navigate={navigate} onDataChanged={refreshPublic} />;
      }
      return (
        <DonorDashboard
          user={user}
          preselectedCampaignId={preselectedCampaignId}
          clearPreselectedCampaign={() => setPreselectedCampaignId(null)}
          navigate={navigate}
          onDataChanged={refreshPublic}
        />
      );
    }

    if (route === '/trail') {
      if (user.role === 'Volunteer') {
        return <VolunteerDashboard user={user} navigate={navigate} onDataChanged={refreshPublic} />;
      }
      return <TrailPage navigate={navigate} />;
    }

    if (route === '/volunteer') {
      if (user.role === 'Donor') {
        return (
          <DonorDashboard
            user={user}
            preselectedCampaignId={preselectedCampaignId}
            clearPreselectedCampaign={() => setPreselectedCampaignId(null)}
            navigate={navigate}
            onDataChanged={refreshPublic}
          />
        );
      }
      return <VolunteerDashboard user={user} navigate={navigate} onDataChanged={refreshPublic} />;
    }

    if (route === '/admin') {
      if (user.role !== 'Admin') {
        return user.role === 'Volunteer' ? (
          <VolunteerDashboard user={user} navigate={navigate} onDataChanged={refreshPublic} />
        ) : (
          <DonorDashboard
            user={user}
            preselectedCampaignId={preselectedCampaignId}
            clearPreselectedCampaign={() => setPreselectedCampaignId(null)}
            navigate={navigate}
            onDataChanged={refreshPublic}
          />
        );
      }
      return <AdminDashboard navigate={navigate} onDataChanged={refreshPublic} />;
    }

    if (route === '/profile') {
      return <ProfilePage user={user} onUserUpdated={setUser} />;
    }

    return (
      <LandingPage
        campaigns={campaigns}
        stats={stats}
        atlas={atlas}
        user={user}
        navigate={navigate}
        onSelectCampaignForDonation={(id) => setPreselectedCampaignId(id)}
      />
    );
  };

  if (user && !isPublicMarketingRoute) {
    return (
      <WorkspaceShell
        route={route}
        navigate={navigate}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        goBack={goBack}
        goForward={goForward}
        user={user}
        activeDisaster={activeDisaster}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onLogout={handleLogout}
      >
        {renderContent()}
      </WorkspaceShell>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        route={route}
        navigate={navigate}
        user={user}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        goBack={goBack}
        goForward={goForward}
      />
      <DisasterBanner disaster={activeDisaster} navigate={navigate} canViewIncident={Boolean(user)} />
      <div className="flex-1">{renderContent()}</div>
      <Footer
        navigate={navigate}
        user={user}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />
    </div>
  );
}
