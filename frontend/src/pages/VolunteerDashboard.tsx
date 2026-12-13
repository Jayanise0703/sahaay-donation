import { ArrowRight, PackageCheck, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDateTimeFull, formatNumber } from '../api/client';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { DistributionLog, InventoryItem, Requirement, User } from '../types/donum';

interface VolunteerDashboardProps {
  user: User;
  navigate: (to: AppRoute) => void;
  onDataChanged: () => void;
}

export function VolunteerDashboard({ user, navigate, onDataChanged }: VolunteerDashboardProps) {
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [traceable, setTraceable] = useState<Array<{ donationId: number; itemName: string; remaining: number }>>([]);
  const [distributions, setDistributions] = useState<DistributionLog[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [requirementId, setRequirementId] = useState<string>('');
  const [donationId, setDonationId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('25');
  const [notes, setNotes] = useState<string>('');
  const [tab, setTab] = useState<'needs' | 'inventory' | 'history'>('needs');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getVolunteerDashboard();
      setRequirements(res.pendingRequirements);
      setTraceable(res.traceableDonations);
      setDistributions(res.myDistributions);
      setInventory(res.inventory);
      if (!requirementId && res.pendingRequirements.length > 0) {
        setRequirementId(String(res.pendingRequirements[0].requirementId));
      }
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to load dispatch data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user.userId]);

  const selectedReq = requirements.find((r) => String(r.requirementId) === requirementId);
  const matchingTraceable = selectedReq
    ? traceable.filter((t) => t.itemName.toLowerCase() === selectedReq.itemName.toLowerCase())
    : traceable;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await api.logDistribution({
        requirementId: Number(requirementId),
        quantity: Number(quantity),
        donationId: donationId ? Number(donationId) : null,
        notes: notes.trim() || undefined,
      });
      setFeedback({
        kind: 'ok',
        text: 'Distribution logged. Depot stock, requirement fulfillment, and donor trail updated.',
      });
      setNotes('');
      setDonationId('');
      await load();
      onDataChanged();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not log distribution.' });
    } finally {
      setSubmitting(false);
    }
  };

  const totalUnitsDelivered = distributions.reduce((s, d) => s + d.quantityDistributed, 0);
  const lowStockCount = inventory.filter(
    (i) => i.stockStatus === 'CRITICAL' || i.stockStatus === 'OUT_OF_STOCK' || i.stockStatus === 'LOW'
  ).length;

  return (
    <div className="w-full overflow-x-hidden">
      <section className="relative overflow-hidden bg-[#163d2d] px-4 pb-24 pt-10 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#1f543e] opacity-60" />
          <div className="absolute -right-16 top-0 h-64 w-64 rounded-full bg-[#1f543e] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#86efac]">
              Volunteer Dispatch Center
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Field Dispatch · {user.fullName}
            </h1>
            <p className="mt-1.5 text-sm text-white/80">
              Log warehouse dispatches against verified field deficits and track depot readiness across active camps.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/atlas')}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#163d2d] shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            Relief Atlas
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <main className="relative px-4 pb-12 pt-2 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--parchment)' }}>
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

        <div className="relative z-10 mx-auto -mt-12 max-w-7xl">
          {/* Unified Telemetry Strip */}
          <section className="sahaay-elevated grid overflow-hidden sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-b border-r p-5 lg:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Open field needs
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(requirements.length)}
              </div>
            </div>
            <div className="border-b p-5 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Deliveries logged
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(distributions.length)}
              </div>
            </div>
            <div className="border-b border-r p-5 sm:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Units delivered
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                {formatNumber(totalUnitsDelivered)}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Low-stock depots
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--warn)' }}>
                {formatNumber(lowStockCount)}
              </div>
            </div>
          </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="sahaay-panel p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <Truck className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Log new distribution
            </h2>
          </div>

          {feedback && (
            <div
              role="status"
              className="mt-4 rounded px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: feedback.kind === 'ok' ? 'var(--ok-soft)' : 'var(--danger-soft)',
                color: feedback.kind === 'ok' ? 'var(--ok)' : 'var(--danger)',
              }}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="disp-req" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Target requirement
              </label>
              <select
                id="disp-req"
                required
                value={requirementId}
                onChange={(e) => {
                  setRequirementId(e.target.value);
                  setDonationId('');
                }}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              >
                {requirements.map((r) => (
                  <option key={r.requirementId} value={r.requirementId}>
                    [{r.urgency}] {r.location} — {r.itemName} ({r.quantityNeeded - r.quantityFulfilled} left)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="disp-trace" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Trace to donor pledge (optional)
              </label>
              <select
                id="disp-trace"
                value={donationId}
                onChange={(e) => setDonationId(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">General depot reserve</option>
                {matchingTraceable.map((t) => (
                  <option key={t.donationId} value={t.donationId}>
                    Pledge #{t.donationId} · {t.itemName} ({t.remaining} left)
                  </option>
                ))}
              </select>
              {selectedReq && matchingTraceable.length === 0 && (
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  No open donor pledge matches {selectedReq.itemName}; dispatch draws from depot reserve.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="disp-qty" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Quantity distributed
              </label>
              <input
                id="disp-qty"
                type="number"
                required
                min={1}
                max={100000}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="disp-notes" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Handover notes
              </label>
              <textarea
                id="disp-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Camp sector, convoy vehicle, or receiver..."
                className="sahaay-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || requirements.length === 0}
              className="sahaay-btn-primary w-full px-5 py-2.5 text-sm disabled:opacity-60"
            >
              {submitting ? 'Logging delivery...' : 'Record distribution'}
            </button>
          </form>
        </section>

        <section className="sahaay-elevated p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--rule)' }}>
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                Field operations
              </h2>
            </div>

            <div className="inline-flex rounded-full border p-1" style={{ borderColor: 'var(--border)' }}>
              {(
                [
                  { id: 'needs', label: 'Pending Needs' },
                  { id: 'inventory', label: 'Depots' },
                  { id: 'history', label: 'My Deliveries' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className="rounded-full px-3.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: tab === t.id ? 'var(--accent)' : 'transparent',
                    color: tab === t.id ? '#FFFFFF' : 'var(--muted)',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>
              Loading operational data...
            </div>
          ) : tab === 'needs' ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    <th className="py-2.5 pr-3">Urgency</th>
                    <th className="py-2.5 pr-3">Location &amp; Item</th>
                    <th className="py-2.5 pr-3">Fulfillment Runway</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {requirements.map((r) => {
                    const remaining = Math.max(0, r.quantityNeeded - r.quantityFulfilled);
                    const isSelected = String(r.requirementId) === requirementId;
                    return (
                      <tr key={r.requirementId}>
                        <td className="py-3.5 pr-3">
                          <StatusLabel value={r.urgency} />
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="font-semibold" style={{ color: 'var(--text)' }}>
                            {r.itemName}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--muted)' }}>
                            {r.location} · {r.campaignName}
                          </div>
                        </td>
                        <td className="py-3.5 pr-3 min-w-[140px]">
                          <div className="flex justify-between font-mono text-[11px] tabular-nums">
                            <span className="font-bold" style={{ color: 'var(--text)' }}>
                              {formatNumber(remaining)} left
                            </span>
                            <span style={{ color: 'var(--muted)' }}>{r.fulfillmentPercent}%</span>
                          </div>
                          <div className="mt-1 grid grid-cols-10 gap-0.5">
                            {Array.from({ length: 10 }).map((_, idx) => (
                              <div
                                key={idx}
                                className="h-1.5"
                                style={{
                                  backgroundColor: r.fulfillmentPercent >= (idx + 1) * 10 ? 'var(--accent)' : 'var(--raised)',
                                }}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setRequirementId(String(r.requirementId));
                              setDonationId('');
                            }}
                            className="rounded px-2.5 py-1 text-xs font-semibold transition-colors"
                            style={{
                              backgroundColor: isSelected ? 'var(--accent)' : 'transparent',
                              color: isSelected ? '#FFFFFF' : 'var(--accent-ink)',
                            }}
                          >
                            {isSelected ? 'Loaded' : 'Load'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : tab === 'inventory' ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    <th className="py-2.5 pr-3">Item &amp; Category</th>
                    <th className="py-2.5 pr-3">Depot</th>
                    <th className="py-2.5 pr-3">Stock Needle</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {inventory.map((item) => {
                    const ratioPct = Math.min(100, Math.round((item.quantity / Math.max(1, item.minThreshold * 2)) * 100));
                    const barColor =
                      item.stockStatus === 'ADEQUATE'
                        ? 'var(--ok)'
                        : item.stockStatus === 'LOW'
                        ? 'var(--warn)'
                        : 'var(--danger)';
                    return (
                      <tr key={item.itemId}>
                        <td className="py-3.5 pr-3">
                          <div className="font-semibold" style={{ color: 'var(--text)' }}>
                            {item.itemName}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--muted)' }}>
                            {item.category}
                          </div>
                        </td>
                        <td className="py-3.5 pr-3 text-xs" style={{ color: 'var(--muted)' }}>
                          {item.warehouseName}
                        </td>
                        <td className="py-3.5 pr-3 min-w-[150px]">
                          <div className="font-mono text-xs font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                            {formatNumber(item.quantity)} {item.unit}
                          </div>
                          <div className="relative mt-1 h-1.5 w-full" style={{ backgroundColor: 'var(--raised)' }}>
                            <div className="h-full" style={{ width: `${ratioPct}%`, backgroundColor: barColor }} />
                            <div className="absolute top-0 bottom-0 left-1/2 w-[2px]" style={{ backgroundColor: 'var(--text)' }} />
                          </div>
                        </td>
                        <td className="py-3.5 text-right">
                          <StatusLabel value={item.stockStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              {distributions.length === 0 ? (
                <p className="py-8 text-center text-sm" style={{ color: 'var(--muted)' }}>
                  No deliveries recorded under your account yet.
                </p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                      <th className="py-2.5 pr-3">When</th>
                      <th className="py-2.5 pr-3">Location &amp; Item</th>
                      <th className="py-2.5 text-right">Quantity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                    {distributions.map((dl) => (
                      <tr key={dl.logId}>
                        <td className="py-3.5 pr-3 font-mono text-xs tabular-nums whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                          {formatDateTimeFull(dl.distributedAt)}
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="font-semibold" style={{ color: 'var(--text)' }}>
                            {dl.location} · {dl.itemName}
                          </div>
                          {dl.notes && (
                            <div className="text-xs" style={{ color: 'var(--muted)' }}>
                              {dl.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 text-right font-mono font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                          {formatNumber(dl.quantityDistributed)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      </div>
        </div>
      </main>
    </div>
  );
}
