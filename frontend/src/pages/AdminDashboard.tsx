import { Activity, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, formatDateTime, formatDateTimeFull, formatINR, formatNumber, getBatchSeal } from '../api/client';
import { AdminCharts } from '../components/AdminCharts';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type {
  AdminStats,
  Campaign,
  DashboardChartsData,
  DistributionLog,
  Donation,
  InventoryItem,
  MatchingPlanEntry,
  Requirement,
  UrgencyLevel,
} from '../types/donum';

interface AdminDashboardProps {
  navigate: (to: AppRoute) => void;
  onDataChanged: () => void;
}

type AdminTab = 'overview' | 'requirements' | 'donations' | 'inventory' | 'distributions';

const SURGE_SCENARIOS = [
  { pct: 0, label: 'Baseline (0%)' },
  { pct: 25, label: '+25% Flood Surge' },
  { pct: 50, label: '+50% Major Escalation' },
  { pct: 100, label: '+100% Severe Crisis' },
];

export function AdminDashboard({ navigate, onDataChanged }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [charts, setCharts] = useState<DashboardChartsData | null>(null);
  const [matchingPlan, setMatchingPlan] = useState<MatchingPlanEntry[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [distributions, setDistributions] = useState<DistributionLog[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [surgePct, setSurgePct] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [reqLocation, setReqLocation] = useState('');
  const [reqItem, setReqItem] = useState('');
  const [reqQty, setReqQty] = useState('500');
  const [reqUrgency, setReqUrgency] = useState<UrgencyLevel>('Critical');
  const [reqCampaignId, setReqCampaignId] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [addingReq, setAddingReq] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminDashboard();
      setStats(data.stats);
      setCharts(data.charts);
      setMatchingPlan(data.matchingPlan);
      setDonations(data.donations);
      setRequirements(data.pendingRequirements);
      setInventory(data.inventory);
      setDistributions(data.recentDistributions);
      setCampaigns(data.campaigns);
      if (!reqCampaignId && data.campaigns.length > 0) {
        setReqCampaignId(String(data.campaigns[0].campaignId));
      }
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to load admin console.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const simulatedPlan = useMemo(() => {
    const multiplier = 1 + surgePct / 100;
    return matchingPlan
      .map((entry) => {
        const simNeed = Math.ceil(entry.quantityNeeded * multiplier);
        const simMatch: MatchingPlanEntry['matchType'] =
          entry.availableStock >= simNeed ? 'FULL' : entry.availableStock > 0 ? 'PARTIAL' : 'NONE';
        const stockoutGap = Math.max(0, simNeed - entry.availableStock);
        const urgencyPts =
          entry.urgency === 'Critical' ? 40 : entry.urgency === 'High' ? 30 : entry.urgency === 'Medium' ? 15 : 5;
        const gapPenalty = simMatch === 'NONE' ? 20 : simMatch === 'PARTIAL' ? 10 : 0;
        const simScore =
          urgencyPts + Math.min(30, Math.floor((simNeed / Math.max(1, entry.quantityNeeded)) * 22)) + gapPenalty;
        return {
          ...entry,
          simNeed,
          simMatch,
          stockoutGap,
          simScore,
        };
      })
      .sort((a, b) => b.simScore - a.simScore);
  }, [matchingPlan, surgePct]);

  const stockoutRiskCount = simulatedPlan.filter((p) => p.simMatch !== 'FULL').length;

  const handleAddRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setAddingReq(true);
    try {
      await api.addRequirement({
        location: reqLocation,
        itemName: reqItem,
        quantityNeeded: Number(reqQty),
        urgency: reqUrgency,
        campaignId: reqCampaignId ? Number(reqCampaignId) : null,
        description: reqDesc.trim() || undefined,
      });
      setFeedback({ kind: 'ok', text: `Added requirement for ${reqItem} in ${reqLocation}.` });
      setReqLocation('');
      setReqItem('');
      setReqDesc('');
      await load();
      onDataChanged();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not add requirement.' });
    } finally {
      setAddingReq(false);
    }
  };

  const handleDelete = async (entity: 'donation' | 'requirement' | 'distribution', id: number) => {
    setFeedback(null);
    try {
      await api.deleteAdminRecord(entity, id);
      setFeedback({ kind: 'ok', text: `Deleted ${entity} #${id} and synchronized ledger totals.` });
      await load();
      onDataChanged();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      <section className="relative overflow-hidden bg-[#6e0f1c] px-4 pb-24 pt-10 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#871828] opacity-60" />
          <div className="absolute -right-16 top-0 h-64 w-64 rounded-full bg-[#871828] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb4ba]">
              Admin Control Center
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Operations &amp; Matching Console
            </h1>
            <p className="mt-1.5 text-sm text-white/80">
              Stress-test depot reserves against surge scenarios, inspect telemetry instruments, and govern records.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/disasters')}
            className="rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#6e0f1c] shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            Manage incidents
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
          {/* Unified Architectural Telemetry Strip */}
          {stats && (
            <section
              className="sahaay-elevated grid grid-cols-2 overflow-hidden lg:grid-cols-5"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="border-b border-r p-5 lg:border-b-0" style={{ borderColor: 'var(--rule)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Total donations
                </div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                  {formatNumber(stats.totalDonations)}
                </div>
              </div>
              <div className="border-b p-5 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--rule)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Cash raised
                </div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                  {formatINR(stats.totalCashRaised)}
                </div>
              </div>
              <div className="border-b border-r p-5 lg:border-b-0" style={{ borderColor: 'var(--rule)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Distributions
                </div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                  {formatNumber(stats.totalDistributions)}
                </div>
              </div>
              <div className="border-b p-5 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--rule)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Pending needs
                </div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {formatNumber(stats.pendingRequirements)}
                </div>
              </div>
              <div className="col-span-2 p-5 lg:col-span-1">
                <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                  Low stock alerts
                </div>
                <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--danger)' }}>
                  {formatNumber(stats.lowStockItems)}
                </div>
              </div>
            </section>
          )}

          {feedback && (
            <div
              role="status"
              className="mt-6 rounded-2xl px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: feedback.kind === 'ok' ? 'var(--ok-soft)' : 'var(--danger-soft)',
                color: feedback.kind === 'ok' ? 'var(--ok)' : 'var(--danger)',
              }}
            >
              {feedback.text}
            </div>
          )}

          {/* Segmented Architectural Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
            {(
              [
                { id: 'overview', label: 'Telemetry & Surge Simulator' },
                { id: 'requirements', label: `Requirements (${requirements.length})` },
                { id: 'donations', label: `Donations (${donations.length})` },
                { id: 'inventory', label: `Inventory (${inventory.length})` },
                { id: 'distributions', label: `Distributions (${distributions.length})` },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                    color: active ? '#FFFFFF' : 'var(--muted)',
                    border: active ? '1px solid var(--accent)' : '1px solid var(--border)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

      {loading ? (
        <div className="py-16 text-center text-sm" style={{ color: 'var(--muted)' }}>
          Loading operations dashboard...
        </div>
      ) : tab === 'overview' ? (
        <div className="mt-8 space-y-8">
          {charts && <AdminCharts charts={charts} />}

          {/* Novel Feature: Supply Runway Matrix & Crisis Surge Simulator */}
          <section className="sahaay-elevated p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--rule)' }}>
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                    Supply Runway Matrix &amp; Crisis Surge Simulator
                  </h2>
                </div>
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Stress-test depot stock needles against demand escalation without altering live records.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {SURGE_SCENARIOS.map((sc) => {
                  const active = surgePct === sc.pct;
                  return (
                    <button
                      key={sc.pct}
                      type="button"
                      onClick={() => setSurgePct(sc.pct)}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                        color: active ? '#FFFFFF' : 'var(--muted)',
                      }}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {surgePct > 0 && (
              <div
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded px-4 py-3 text-xs font-medium"
                style={{ backgroundColor: 'var(--warn-soft)', color: 'var(--warn)' }}
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Activity className="h-4 w-4" />
                  Simulating +{surgePct}% regional demand surge: {stockoutRiskCount} of {simulatedPlan.length} active
                  camps face partial or zero depot coverage.
                </span>
                <button type="button" onClick={() => setSurgePct(0)} className="font-semibold underline whitespace-nowrap">
                  Reset to baseline
                </button>
              </div>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    <th className="py-3 pr-3">Rank / Score</th>
                    <th className="py-3 pr-3">Urgency</th>
                    <th className="py-3 pr-3">Camp &amp; Item</th>
                    <th className="py-3 pr-3">Stock vs. Demand Runway</th>
                    <th className="py-3 pr-3">Coverage</th>
                    <th className="py-3 text-right">Procurement Deficit</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {simulatedPlan.slice(0, 12).map((row, idx) => {
                    const coverageRatio = Math.min(100, Math.round((row.availableStock / Math.max(1, row.simNeed)) * 100));
                    return (
                      <tr key={row.requirementId} className="transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-flex h-5 w-6 items-center justify-center font-mono text-[11px] font-bold"
                              style={{
                                backgroundColor: idx < 3 ? 'var(--accent)' : 'var(--raised)',
                                color: idx < 3 ? '#FFFFFF' : 'var(--text)',
                                borderRadius: '2px',
                              }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-mono text-xs font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                              {row.simScore}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <StatusLabel value={row.urgency} />
                        </td>
                        <td className="py-3.5 pr-3">
                          <div className="font-semibold" style={{ color: 'var(--text)' }}>
                            {row.itemName}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--muted)' }}>
                            {row.location}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 min-w-[200px]">
                          <div className="flex justify-between font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
                            <span>Stock {formatNumber(row.availableStock)}</span>
                            <span style={{ color: 'var(--text)' }}>Need {formatNumber(row.simNeed)}</span>
                          </div>
                          <div className="mt-1.5 flex h-2 w-full overflow-hidden" style={{ backgroundColor: 'var(--raised)' }}>
                            <div
                              style={{
                                width: `${coverageRatio}%`,
                                backgroundColor:
                                  row.simMatch === 'FULL'
                                    ? 'var(--ok)'
                                    : row.simMatch === 'PARTIAL'
                                    ? 'var(--warn)'
                                    : 'var(--danger)',
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 pr-3">
                          <StatusLabel value={row.simMatch} />
                        </td>
                        <td
                          className="py-3.5 text-right font-mono text-xs font-bold tabular-nums"
                          style={{ color: row.stockoutGap > 0 ? 'var(--danger)' : 'var(--ok)' }}
                        >
                          {row.stockoutGap > 0 ? `-${formatNumber(row.stockoutGap)} units` : 'Covered'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : tab === 'requirements' ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="sahaay-panel p-6 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
                Add field requirement
              </h2>
            </div>

            <form onSubmit={handleAddRequirement} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                  Location / Relief camp
                </label>
                <input
                  type="text"
                  required
                  value={reqLocation}
                  onChange={(e) => setReqLocation(e.target.value)}
                  placeholder="e.g. Jorhat Camp #4, Assam"
                  className="sahaay-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                  Item needed
                </label>
                <input
                  type="text"
                  required
                  value={reqItem}
                  onChange={(e) => setReqItem(e.target.value)}
                  placeholder="e.g. Water Purifier Tablets"
                  className="sahaay-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Quantity
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={reqQty}
                    onChange={(e) => setReqQty(e.target.value)}
                    className="sahaay-input w-full px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Urgency
                  </label>
                  <select
                    value={reqUrgency}
                    onChange={(e) => setReqUrgency(e.target.value as UrgencyLevel)}
                    className="sahaay-input w-full px-3 py-2 text-sm"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                  Campaign
                </label>
                <select
                  value={reqCampaignId}
                  onChange={(e) => setReqCampaignId(e.target.value)}
                  className="sahaay-input w-full px-3 py-2 text-sm"
                >
                  <option value="">General Relief</option>
                  {campaigns.map((c) => (
                    <option key={c.campaignId} value={c.campaignId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder="Context for volunteers..."
                  className="sahaay-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={addingReq}
                className="sahaay-btn-primary w-full px-4 py-2.5 text-sm disabled:opacity-60"
              >
                {addingReq ? 'Saving...' : 'Publish requirement'}
              </button>
            </form>
          </section>

          <section className="sahaay-elevated p-6 lg:col-span-8">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Pending field requirements
            </h2>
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
                  {requirements.map((r) => (
                    <tr key={r.requirementId}>
                      <td className="py-3.5 pr-3">
                        <StatusLabel value={r.urgency} />
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold" style={{ color: 'var(--text)' }}>
                          {r.itemName} · {r.location}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--muted)' }}>
                          {r.campaignName}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 min-w-[160px]">
                        <div className="flex justify-between font-mono text-[11px] tabular-nums">
                          <span style={{ color: 'var(--text)' }}>
                            {formatNumber(r.quantityFulfilled)} / {formatNumber(r.quantityNeeded)}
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
                          onClick={() => handleDelete('requirement', r.requirementId)}
                          aria-label={`Delete requirement ${r.requirementId}`}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : tab === 'donations' ? (
        <section className="sahaay-elevated mt-8 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Contribution custody ledger
            </h2>
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              Deleting a record reverses campaign raised totals or central depot stock
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                  <th className="py-2.5 pr-3">Batch Seal &amp; Date</th>
                  <th className="py-2.5 pr-3">Donor</th>
                  <th className="py-2.5 pr-3">Type / Campaign</th>
                  <th className="py-2.5 pr-3 text-right">Amount / Qty</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                {donations.map((d) => (
                  <tr key={d.donationId}>
                    <td className="py-3.5 pr-3 whitespace-nowrap font-mono text-xs tabular-nums">
                      <div style={{ color: 'var(--sky-ink)' }}>{getBatchSeal(d.donationId, d.donationDate)}</div>
                      <div style={{ color: 'var(--muted)' }}>{formatDateTime(d.donationDate)}</div>
                    </td>
                    <td className="py-3.5 pr-3 font-medium" style={{ color: 'var(--text)' }}>
                      {d.donorName}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold" style={{ color: 'var(--text)' }}>
                        {d.type === 'Cash' ? 'Cash' : d.itemName}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--muted)' }}>
                        {d.campaignName || 'General Relief'}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 text-right font-mono font-bold tabular-nums whitespace-nowrap" style={{ color: 'var(--text)' }}>
                      {d.type === 'Cash' ? formatINR(d.amountOrQuantity) : `${formatNumber(d.amountOrQuantity)} units`}
                    </td>
                    <td className="py-3.5 pr-3">
                      <StatusLabel value={d.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete('donation', d.donationId)}
                        className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'inventory' ? (
        <section className="sahaay-elevated mt-8 p-6">
          <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
            Warehouse reserve threshold matrix
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                  <th className="py-2.5 pr-3">Item &amp; Category</th>
                  <th className="py-2.5 pr-3">Depot</th>
                  <th className="py-2.5 pr-3">Reserve vs. Threshold Needle</th>
                  <th className="py-2.5 text-right">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                {inventory.map((i) => {
                  const ratioPct = Math.min(100, Math.round((i.quantity / Math.max(1, i.minThreshold * 2)) * 100));
                  const barColor =
                    i.stockStatus === 'ADEQUATE'
                      ? 'var(--ok)'
                      : i.stockStatus === 'LOW'
                      ? 'var(--warn)'
                      : 'var(--danger)';
                  return (
                    <tr key={i.itemId}>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold" style={{ color: 'var(--text)' }}>
                          {i.itemName}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--muted)' }}>
                          {i.category}
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-xs font-medium" style={{ color: 'var(--text)' }}>
                        {i.warehouseName}
                      </td>
                      <td className="py-3.5 pr-4 min-w-[200px]">
                        <div className="flex justify-between font-mono text-[11px] tabular-nums">
                          <span className="font-bold" style={{ color: 'var(--text)' }}>
                            {formatNumber(i.quantity)} {i.unit}
                          </span>
                          <span style={{ color: 'var(--muted)' }}>Min {formatNumber(i.minThreshold)}</span>
                        </div>
                        <div className="relative mt-1.5 h-2 w-full" style={{ backgroundColor: 'var(--raised)' }}>
                          <div className="h-full" style={{ width: `${ratioPct}%`, backgroundColor: barColor }} />
                          <div
                            title="Minimum threshold"
                            className="absolute top-0 bottom-0 left-1/2 w-[2px]"
                            style={{ backgroundColor: 'var(--text)' }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 text-right">
                        <StatusLabel value={i.stockStatus} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="sahaay-elevated mt-8 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Recent field distributions
            </h2>
            <span className="text-xs" style={{ color: 'var(--muted)' }}>
              Deleting a distribution log restores depot stock and requirement deficit
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                  <th className="py-2.5 pr-3">Time</th>
                  <th className="py-2.5 pr-3">Volunteer</th>
                  <th className="py-2.5 pr-3">Location &amp; Item</th>
                  <th className="py-2.5 pr-3 text-right">Qty</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                {distributions.map((dl) => (
                  <tr key={dl.logId}>
                    <td className="py-3.5 pr-3 font-mono text-xs tabular-nums whitespace-nowrap" style={{ color: 'var(--muted)' }}>
                      {formatDateTimeFull(dl.distributedAt)}
                    </td>
                    <td className="py-3.5 pr-3 font-medium" style={{ color: 'var(--text)' }}>
                      {dl.volunteerName}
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
                    <td className="py-3.5 pr-3 text-right font-mono font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                      {formatNumber(dl.quantityDistributed)}
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete('distribution', dl.logId)}
                        className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
        </div>
      </main>
    </div>
  );
}
