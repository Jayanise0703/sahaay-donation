import { ArrowRight, ExternalLink, FileText, HeartHandshake } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDateTime, formatINR, formatNumber, getBatchSeal } from '../api/client';
import { EditorialImage, getCampaignImage } from '../components/EditorialImage';
import type { AppRoute } from '../components/Navbar';
import { ReceiptModal } from '../components/ReceiptModal';
import { StatusLabel } from '../components/StatusLabel';
import type { Campaign, Donation, DonationType, User } from '../types/donum';

interface DonorDashboardProps {
  user: User;
  preselectedCampaignId: number | null;
  clearPreselectedCampaign: () => void;
  navigate: (to: AppRoute) => void;
  onDataChanged: () => void;
}

const COMMON_KIND_ITEMS = [
  'Rice (25kg bags)',
  'Blankets',
  'Hygiene Kits',
  'Water Purifier Tablets',
  'Tarpaulin Sheets',
  'First Aid Kits',
  'Winterization Kits',
  'Ready-to-Eat Meals',
];

export function DonorDashboard({
  user,
  preselectedCampaignId,
  clearPreselectedCampaign,
  navigate,
  onDataChanged,
}: DonorDashboardProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [receiptDonation, setReceiptDonation] = useState<Donation | null>(null);

  const [type, setType] = useState<DonationType>('Cash');
  const [amountOrQuantity, setAmountOrQuantity] = useState<string>('5000');
  const [itemName, setItemName] = useState<string>('Blankets');
  const [campaignId, setCampaignId] = useState<string>(preselectedCampaignId ? String(preselectedCampaignId) : '');
  const [notes, setNotes] = useState<string>('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getDonorDashboard();
      setDonations(data.myDonations);
      setCampaigns(data.activeCampaigns);
      if (preselectedCampaignId) {
        setCampaignId(String(preselectedCampaignId));
        clearPreselectedCampaign();
      } else if (!campaignId && data.activeCampaigns.length > 0) {
        setCampaignId(String(data.activeCampaigns[0].campaignId));
      }
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to load donor data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [user.userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await api.createDonation({
        type,
        amountOrQuantity: Number(amountOrQuantity),
        itemName: type === 'Kind' ? itemName : undefined,
        campaignId: campaignId ? Number(campaignId) : null,
        notes: notes.trim() || undefined,
      });
      setFeedback({
        kind: 'ok',
        text:
          type === 'Cash'
            ? 'Contribution recorded and credited to the campaign target.'
            : 'In-kind pledge added to depot inventory with a verifiable batch seal.',
      });
      setNotes('');
      await load();
      onDataChanged();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not record donation.' });
    } finally {
      setSubmitting(false);
    }
  };

  const totalCash = donations.filter((d) => d.type === 'Cash').reduce((s, d) => s + d.amountOrQuantity, 0);
  const totalKindUnits = donations.filter((d) => d.type === 'Kind').reduce((s, d) => s + d.amountOrQuantity, 0);
  const deliveredCount = donations.filter((d) => d.status === 'Delivered').length;
  const cashCount = donations.filter((d) => d.type === 'Cash').length;
  const kindCount = donations.filter((d) => d.type === 'Kind').length;
  const cashRatio = donations.length > 0 ? Math.round((cashCount / donations.length) * 100) : 100;
  const selectedCampaignIdx = campaigns.findIndex((c) => String(c.campaignId) === campaignId);
  const selectedCampaign = selectedCampaignIdx >= 0 ? campaigns[selectedCampaignIdx] : null;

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
              Donor Workspace
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome back, {user.fullName}
            </h1>
            <p className="mt-1.5 text-sm text-white/80">
              Allocate funds or supplies, download Section 80G tax receipts, and inspect camp custody trails.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/trail')}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#6e0f1c] shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
          >
            Open Impact Trail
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
                Total cash given
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatINR(totalCash)}
              </div>
            </div>
            <div className="border-b p-5 lg:border-b-0 lg:border-r" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                In-kind units pledged
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(totalKindUnits)}
              </div>
            </div>
            <div className="border-b border-r p-5 sm:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--muted)' }}>
                <span>Contribution split</span>
                <span className="font-mono tabular-nums">{cashCount}C / {kindCount}K</span>
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(donations.length)}
              </div>
              <div className="mt-2 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full">
                <div style={{ width: `${cashRatio}%`, backgroundColor: 'var(--accent)' }} />
                <div style={{ width: `${100 - cashRatio}%`, backgroundColor: 'var(--sky)' }} />
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Delivered to camps
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                {formatNumber(deliveredCount)}
              </div>
            </div>
          </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="sahaay-panel p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Make a contribution
            </h2>
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            Cash gifts credit the selected campaign directly. Goods pledges enter depot stock for field dispatch.
          </p>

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
              <span className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Contribution type
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['Cash', 'Kind'] as const).map((t) => {
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setType(t);
                        setAmountOrQuantity(t === 'Cash' ? '5000' : '50');
                      }}
                      className="rounded border px-3 py-2 text-sm font-semibold transition-colors"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--control)',
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                        color: active ? '#FFFFFF' : 'var(--text)',
                      }}
                    >
                      {t === 'Cash' ? 'Cash (INR ₹)' : 'In-Kind Goods'}
                    </button>
                  );
                })}
              </div>
            </div>

            {type === 'Kind' && (
              <div>
                <label htmlFor="don-item" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                  Relief item name
                </label>
                <input
                  id="don-item"
                  list="sahaay-kind-items"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Blankets or Rice (25kg bags)"
                  className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                />
                <datalist id="sahaay-kind-items">
                  {COMMON_KIND_ITEMS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>
            )}

            <div>
              <label htmlFor="don-amount" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                {type === 'Cash' ? 'Amount (₹)' : 'Quantity (units)'}
              </label>
              <input
                id="don-amount"
                type="number"
                required
                min={1}
                value={amountOrQuantity}
                onChange={(e) => setAmountOrQuantity(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="don-campaign" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Target campaign
              </label>
              <select
                id="don-campaign"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="sahaay-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">General Relief Fund</option>
                {campaigns.map((c) => (
                  <option key={c.campaignId} value={c.campaignId}>
                    {c.name} ({c.orgName})
                  </option>
                ))}
              </select>

              {selectedCampaign && (
                <div
                  className="mt-3 overflow-hidden rounded-2xl border"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--raised)' }}
                >
                  <div className="relative h-36 w-full overflow-hidden">
                    <EditorialImage
                      src={getCampaignImage(selectedCampaign.campaignId, selectedCampaign.name, selectedCampaignIdx)}
                      alt={`${selectedCampaign.name} preview`}
                      fallbackTitle={selectedCampaign.orgName}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white">
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ffb4ba] truncate">
                          {selectedCampaign.orgName}
                        </div>
                        <div className="text-xs font-bold leading-snug line-clamp-1">{selectedCampaign.name}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/campaign/${selectedCampaign.campaignId}`)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#141210] transition-transform hover:scale-105"
                      >
                        Details
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2 font-mono text-[11px] tabular-nums" style={{ color: 'var(--muted)' }}>
                    <span>{selectedCampaign.progressPercent}% funded</span>
                    <span>
                      {formatINR(selectedCampaign.raisedAmount)} / {formatINR(selectedCampaign.targetAmount)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="don-notes" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                Notes (optional)
              </label>
              <textarea
                id="don-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Pickup instructions or dedication note..."
                className="sahaay-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="sahaay-btn-primary w-full px-5 py-2.5 text-sm disabled:opacity-60"
            >
              {submitting ? 'Recording...' : type === 'Cash' ? 'Confirm cash contribution' : 'Pledge relief goods'}
            </button>
          </form>
        </section>

        <section className="sahaay-elevated p-6 lg:col-span-7">
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Contribution custody ledger
            </h2>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Download Section 80G tax receipts or inspect batch verification seals for physical supplies.
            </p>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>
              Loading ledger...
            </div>
          ) : donations.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>
              No contributions recorded yet. Use the form beside to log your first gift.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                    <th className="py-2.5 pr-3">Batch Seal &amp; Date</th>
                    <th className="py-2.5 pr-3">Type / Campaign</th>
                    <th className="py-2.5 pr-3 text-right">Amount / Qty</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {donations.map((d) => (
                    <tr key={d.donationId} className="transition-colors hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                      <td className="py-3.5 pr-3 whitespace-nowrap font-mono text-xs tabular-nums">
                        <div style={{ color: 'var(--sky-ink)' }}>{getBatchSeal(d.donationId, d.donationDate)}</div>
                        <div style={{ color: 'var(--muted)' }}>{formatDateTime(d.donationDate)}</div>
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="font-semibold" style={{ color: 'var(--text)' }}>
                          {d.type === 'Cash' ? 'Cash Contribution' : d.itemName}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--muted)' }}>
                          {d.campaignName || 'General Relief Fund'}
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
                          onClick={() => setReceiptDonation(d)}
                          className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                          style={{ color: 'var(--accent-ink)' }}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          80G
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <ReceiptModal donation={receiptDonation} user={user} onClose={() => setReceiptDonation(null)} />
        </div>
      </main>
    </div>
  );
}
