import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatNumber } from '../api/client';
import type { AppRoute } from '../components/Navbar';
import { ReliefAtlasMap } from '../components/ReliefAtlasMap';
import { StatusLabel } from '../components/StatusLabel';
import type { AtlasData, AtlasNeedNode, UrgencyLevel, User } from '../types/donum';

interface AtlasPageProps {
  user: User | null;
  navigate: (to: AppRoute) => void;
}

export function AtlasPage({ user, navigate }: AtlasPageProps) {
  const [atlas, setAtlas] = useState<AtlasData | null>(null);
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyLevel | 'All'>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getAtlas()
      .then((res) => setAtlas(res))
      .finally(() => setLoading(false));
  }, []);

  const handleAction = (_need: AtlasNeedNode) => {
    if (!user) {
      navigate('/login');
    } else if (user.role === 'Volunteer' || user.role === 'Admin') {
      navigate('/volunteer');
    } else {
      navigate('/donor');
    }
  };

  const filteredNeeds =
    atlas?.needs.filter((n) => (urgencyFilter === 'All' ? true : n.urgency === urgencyFilter)) ?? [];

  const maxDist = Math.max(1, ...filteredNeeds.map((n) => n.bestDepot?.distanceKm ?? 0));

  return (
    <div className="w-full overflow-x-hidden">
      {/* Deep Forest Editorial Header Band (Wayanad Rehab Palette) */}
      <section className="relative overflow-hidden bg-[#163d2d] px-4 pb-24 pt-12 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-[#1f543e] opacity-60" />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full bg-[#1f543e] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#86efac]">
              Cartographic Geo-Logistics Network
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Relief &amp; Corridor Atlas
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
              Inspect regional depot reserves, live ground site photos, active field deficits, and shortest stocked
              dispatch corridors across India.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-full border border-white/25 bg-black/20 p-1 backdrop-blur-md">
            {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((lvl) => {
              const active = urgencyFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setUrgencyFilter(lvl)}
                  className="rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: active ? '#ffffff' : 'transparent',
                    color: active ? '#163d2d' : 'rgba(255,255,255,0.85)',
                  }}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curved Wave -> Warm Parchment Interactive Atlas + Corridor Telemetry */}
      <section className="relative px-4 pb-16 pt-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--parchment)' }}>
        <svg
          className="pointer-events-none absolute -top-14 left-0 block h-16 w-full"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,42.7C672,32,768,32,864,42.7C960,53,1056,75,1152,80C1248,85,1344,75,1392,69.3L1440,64L1440,100L1392,100C1344,100,1248,100,1152,100C1056,100,960,100,864,100C768,100,672,100,576,100C480,100,384,100,288,100C192,100,96,100,48,100L0,100Z"
            style={{ fill: 'var(--parchment)' }}
          />
        </svg>

        <div className="mx-auto max-w-7xl">
          <div>
            {loading ? (
              <div className="sahaay-elevated p-12 text-center text-sm" style={{ color: 'var(--muted)' }}>
                Loading cartographic network...
              </div>
            ) : (
              <ReliefAtlasMap
                atlas={atlas}
                user={user}
                urgencyFilter={urgencyFilter}
                onActionForNeed={handleAction}
              />
            )}
          </div>

          {atlas && (
            <section className="sahaay-elevated mt-10 p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-4" style={{ borderColor: 'var(--rule)' }}>
                <h2 className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>
                  Dispatch corridor telemetry ({filteredNeeds.length})
                </h2>
                <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Ranked by urgency and Haversine road-corridor proximity
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                      <th className="py-3 pr-3">Urgency</th>
                      <th className="py-3 pr-3">Corridor Route</th>
                      <th className="py-3 pr-3">Item &amp; Deficit</th>
                      <th className="py-3 pr-3">Distance / ETA Gauge</th>
                      <th className="py-3 text-right">Stock Coverage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                    {filteredNeeds.map((n) => {
                      const distPct = n.bestDepot ? Math.max(12, Math.round((n.bestDepot.distanceKm / maxDist) * 100)) : 0;
                      const covPct = n.bestDepot ? n.bestDepot.coveragePercent : 0;
                      return (
                        <tr key={n.requirementId} className="transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                          <td className="py-3.5 pr-3">
                            <StatusLabel value={n.urgency} />
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-1.5 font-semibold" style={{ color: 'var(--text)' }}>
                              <span>{n.bestDepot ? n.bestDepot.warehouseName.split(' ')[0] : 'Unassigned'}</span>
                              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: 'var(--crimson)' }} />
                              <span>{n.location}</span>
                            </div>
                            <div className="text-xs" style={{ color: 'var(--muted)' }}>
                              {n.campaignName}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3 tabular-nums">
                            <div className="font-semibold" style={{ color: 'var(--text)' }}>
                              {n.itemName}
                            </div>
                            <div className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
                              {formatNumber(n.remaining)} units left
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 min-w-[170px]">
                            {n.bestDepot ? (
                              <div>
                                <div className="flex justify-between font-mono text-[11px] tabular-nums">
                                  <span style={{ color: 'var(--text)' }}>{formatNumber(n.bestDepot.distanceKm)} km</span>
                                  <span style={{ color: 'var(--muted)' }}>ETA {n.bestDepot.etaHours}h</span>
                                </div>
                                <div className="mt-1.5 h-1.5 w-full rounded-full" style={{ backgroundColor: 'var(--raised)' }}>
                                  <div
                                    className="rounded-full"
                                    style={{ width: `${distPct}%`, height: '100%', backgroundColor: '#163d2d' }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                                Direct procurement needed
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 text-right min-w-[120px]">
                            <div
                              className="font-mono text-xs font-bold tabular-nums"
                              style={{ color: covPct > 0 ? 'var(--ok)' : 'var(--danger)' }}
                            >
                              {covPct}%
                            </div>
                            <div className="mt-1 ml-auto grid w-24 grid-cols-10 gap-0.5">
                              {Array.from({ length: 10 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-1.5 rounded-full"
                                  style={{
                                    backgroundColor: covPct >= (idx + 1) * 10 ? 'var(--ok)' : 'var(--raised)',
                                  }}
                                />
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
