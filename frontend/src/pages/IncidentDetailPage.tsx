import { ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDateTimeFull, formatElapsed, formatINR, formatNumber } from '../api/client';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { Campaign, IncidentDetail, UrgencyLevel, User } from '../types/donum';

interface IncidentDetailPageProps {
  disasterId: number;
  user: User | null;
  navigate: (to: AppRoute) => void;
  goBack?: () => void;
  goForward?: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onDataChanged: () => void;
}

export function IncidentDetailPage({
  disasterId,
  user,
  navigate,
  goBack,
  goForward,
  canGoBack = false,
  canGoForward = false,
  onDataChanged,
}: IncidentDetailPageProps) {
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [elapsedTick, setElapsedTick] = useState(0);

  const [location, setLocation] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantityNeeded, setQuantityNeeded] = useState('500');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Critical');
  const [campaignId, setCampaignId] = useState('');
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getIncidentDetail(disasterId);
      setDetail({
        incident: res.incident,
        stats: res.stats,
        needs: res.needs,
        deliveries: res.deliveries,
      });
      setCampaigns(res.campaigns);
      if (!campaignId && res.campaigns.length > 0) {
        setCampaignId(String(res.campaigns[0].campaignId));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incident not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [disasterId]);

  useEffect(() => {
    const id = setInterval(() => setElapsedTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const handleAddNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.addIncidentNeed(disasterId, {
        location,
        itemName,
        quantityNeeded: Number(quantityNeeded),
        urgency,
        campaignId: campaignId ? Number(campaignId) : null,
      });
      setLocation('');
      setItemName('');
      await load();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add need.');
    } finally {
      setAdding(false);
    }
  };

  const handleCloseIncident = async () => {
    try {
      await api.closeDisaster(disasterId);
      await load();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close incident.');
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="sahaay-elevated p-10 text-center text-sm" style={{ color: 'var(--muted)' }}>
          Loading incident command room...
        </div>
      </main>
    );
  }

  if (error || !detail) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="sahaay-elevated p-10 text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--danger)' }}>
            {error || 'Incident not found.'}
          </p>
          <button type="button" onClick={() => navigate('/disasters')} className="sahaay-btn-secondary mt-4 px-5 py-2 text-sm">
            Back to incidents
          </button>
        </div>
      </main>
    );
  }

  const { incident, stats, needs, deliveries } = detail;
  const mostUrgent = needs[0] ?? null;
  const headerBg = incident.status === 'Active' ? '#6e0f1c' : '#123f5e';
  const circleBg = incident.status === 'Active' ? '#871828' : '#1c5378';

  return (
    <div className="w-full overflow-x-hidden">
      {/* Jewel Crimson / Alpine Navy Command Header Band */}
      <section className="relative overflow-hidden px-4 pb-24 pt-12 text-white sm:px-6 lg:px-8" style={{ backgroundColor: headerBg }}>
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full opacity-60" style={{ backgroundColor: circleBg }} />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full opacity-40" style={{ backgroundColor: circleBg }} />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-white/15 pb-4">
            <button
              type="button"
              onClick={() => (canGoBack && goBack ? goBack() : navigate('/disasters'))}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous page
            </button>
            {canGoForward && goForward && (
              <button
                type="button"
                onClick={goForward}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                Next page
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141210]">
                {incident.status}
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white/80">
                {incident.type} · {incident.region}
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {incident.name}
            </h1>
            {incident.summary && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">{incident.summary}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-4 py-2 font-mono text-xs font-semibold tabular-nums text-white backdrop-blur-md">
              <Clock className="h-3.5 w-3.5 text-[#ffb4ba]" />
              <span>Elapsed {formatElapsed(incident.elapsedMinutes + elapsedTick)}</span>
            </div>

            {user?.role === 'Admin' && incident.status === 'Active' && (
              <button
                type="button"
                onClick={handleCloseIncident}
                className="rounded-full bg-white px-5 py-2 text-xs font-bold text-[#6e0f1c] shadow-lg transition-transform hover:-translate-y-0.5"
              >
                Close incident
              </button>
            )}
          </div>
          </div>
        </div>
      </section>

      {/* Curved Wave -> Warm Parchment Command Workspace */}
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
          {/* Unified Telemetry Strip */}
          <section className="sahaay-elevated grid grid-cols-2 overflow-hidden sm:grid-cols-4">
            <div className="border-b border-r p-5 sm:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Cash raised
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatINR(stats.cashRaised)}
              </div>
            </div>
            <div className="border-b p-5 sm:border-b-0 sm:border-r" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Open needs
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                {formatNumber(stats.openNeeds)} of {formatNumber(stats.totalNeeds)}
              </div>
            </div>
            <div className="border-r p-5" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Deliveries completed
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                {formatNumber(stats.deliveries)}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Active volunteers
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(stats.volunteers)}
              </div>
            </div>
          </section>

          {mostUrgent && (
            <div
              className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border px-6 py-4 shadow-sm"
              style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' }}
            >
              <div>
                <div className="font-mono text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-ink)' }}>
                  Most urgent gap
                </div>
                <div className="mt-0.5 text-sm font-bold" style={{ color: 'var(--text)' }}>
                  {mostUrgent.itemName} needed in {mostUrgent.location} —{' '}
                  {formatNumber(mostUrgent.quantityNeeded - mostUrgent.quantityFulfilled)} remaining
                </div>
              </div>
              {user && (user.role === 'Volunteer' || user.role === 'Admin') ? (
                <button
                  type="button"
                  onClick={() => navigate('/volunteer')}
                  className="sahaay-btn-primary px-5 py-2 text-xs whitespace-nowrap"
                >
                  Dispatch stock
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate(user ? '/donor' : '/login')}
                  className="sahaay-btn-primary px-5 py-2 text-xs whitespace-nowrap"
                >
                  {user ? 'Support this response' : 'Sign in to respond'}
                </button>
              )}
            </div>
          )}

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <section className="sahaay-elevated p-6 sm:p-7 lg:col-span-7">
              <h2 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
                Incident deficit matrix ({needs.length})
              </h2>
              {needs.length === 0 ? (
                <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
                  All declared needs for this incident have been fulfilled.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                        <th className="py-2.5 pr-3">Urgency</th>
                        <th className="py-2.5 pr-3">Location &amp; Item</th>
                        <th className="py-2.5">Fulfillment Runway</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                      {needs.map((n) => (
                        <tr key={n.requirementId}>
                          <td className="py-3.5 pr-3">
                            <StatusLabel value={n.urgency} />
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold" style={{ color: 'var(--text)' }}>
                              {n.itemName}
                            </div>
                            <div className="text-xs" style={{ color: 'var(--muted)' }}>
                              {n.location}
                            </div>
                          </td>
                          <td className="py-3.5 min-w-[160px]">
                            <div className="flex justify-between font-mono text-[11px] tabular-nums">
                              <span className="font-bold" style={{ color: 'var(--text)' }}>
                                {formatNumber(n.quantityFulfilled)} / {formatNumber(n.quantityNeeded)}
                              </span>
                              <span style={{ color: 'var(--muted)' }}>{n.fulfillmentPercent}%</span>
                            </div>
                            <div className="mt-1 grid grid-cols-10 gap-0.5">
                              {Array.from({ length: 10 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-1.5 rounded-full"
                                  style={{
                                    backgroundColor: n.fulfillmentPercent >= (idx + 1) * 10 ? 'var(--accent)' : 'var(--raised)',
                                  }}
                                />
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {user?.role === 'Admin' && incident.status === 'Active' && (
                <form onSubmit={handleAddNeed} className="mt-6 border-t pt-5" style={{ borderColor: 'var(--rule)' }}>
                  <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--text)' }}>
                    <Plus className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                    Add incident need
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Camp / District"
                      className="sahaay-input px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="Relief item"
                      className="sahaay-input px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      required
                      min={1}
                      value={quantityNeeded}
                      onChange={(e) => setQuantityNeeded(e.target.value)}
                      placeholder="Qty"
                      className="sahaay-input px-3 py-2 text-sm tabular-nums"
                    />
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                      className="sahaay-input px-3 py-2 text-sm"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                    <select
                      value={campaignId}
                      onChange={(e) => setCampaignId(e.target.value)}
                      className="sahaay-input sm:col-span-2 px-3 py-2 text-sm"
                    >
                      <option value="">General Incident Pool</option>
                      {campaigns.map((c) => (
                        <option key={c.campaignId} value={c.campaignId}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={adding}
                    className="sahaay-btn-primary mt-3 px-5 py-2 text-xs disabled:opacity-60"
                  >
                    {adding ? 'Adding...' : 'Add to incident'}
                  </button>
                </form>
              )}
            </section>

            <section className="sahaay-elevated p-6 sm:p-7 lg:col-span-5">
              <h2 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
                Recent deliveries
              </h2>
              {deliveries.length === 0 ? (
                <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
                  No field deliveries logged for this incident yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {deliveries.map((dl) => (
                    <li key={dl.logId} className="py-3.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold" style={{ color: 'var(--text)' }}>
                          {dl.location} · {dl.itemName}
                        </span>
                        <span className="font-mono font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                          +{formatNumber(dl.quantityDistributed)}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs" style={{ color: 'var(--muted)' }}>
                        {dl.volunteerName} · {formatDateTimeFull(dl.distributedAt)}
                      </div>
                      {dl.notes && (
                        <p className="mt-1 text-xs italic" style={{ color: 'var(--muted)' }}>
                          {dl.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </section>
    </div>
  );
}
