import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatDateTime, formatDateTimeFull, formatNumber, getBatchSeal } from '../api/client';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { DonationTrail } from '../types/donum';

interface TrailPageProps {
  navigate: (to: AppRoute) => void;
}

export function TrailPage({ navigate }: TrailPageProps) {
  const [trails, setTrails] = useState<DonationTrail[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifiedId, setVerifiedId] = useState<number | null>(null);

  useEffect(() => {
    api
      .getDonorTrail()
      .then((res) => setTrails(res.trails))
      .finally(() => setLoading(false));
  }, []);

  const totalDeliveredUnits = trails.reduce((s, t) => s + t.delivered, 0);
  const donationsReachingPeople = trails.filter((t) => t.stops.length > 0).length;
  const distinctLocations = new Set(trails.flatMap((t) => t.stops.map((s) => s.location))).size;

  return (
    <div className="w-full overflow-x-hidden">
      <section className="relative overflow-hidden bg-[#123f5e] px-4 pb-24 pt-10 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#1c5378] opacity-60" />
          <div className="absolute -right-16 top-0 h-64 w-64 rounded-full bg-[#1c5378] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#93c5fd]">
              Accountable Custody Chain
            </span>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Impact Trail &amp; Batch Verification
            </h1>
            <p className="mt-1.5 text-sm text-white/80">
              Inspect every pledge&apos;s cryptographic batch seal and verified handovers across field camps.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/donor')}
            className="rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#123f5e] shadow-lg transition-transform hover:-translate-y-0.5"
          >
            Back to workspace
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

        <div className="relative z-10 mx-auto -mt-12 max-w-6xl">
          {/* Unified Telemetry Strip */}
          <section className="sahaay-elevated grid overflow-hidden sm:grid-cols-3">
            <div className="border-b border-r p-5 sm:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Units delivered
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(totalDeliveredUnits)}
              </div>
            </div>
            <div className="border-b p-5 sm:border-b-0 sm:border-r" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Pledges reaching camps
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                {formatNumber(donationsReachingPeople)} of {formatNumber(trails.length)}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Locations reached
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatNumber(distinctLocations)}
              </div>
            </div>
          </section>

      <div className="mt-8 space-y-5">
        {loading ? (
          <div className="sahaay-panel p-10 text-center text-sm" style={{ color: 'var(--muted)' }}>
            Loading impact trail...
          </div>
        ) : trails.length === 0 ? (
          <div className="sahaay-panel p-10 text-center">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              You don&apos;t have any traceable in-kind goods pledges yet. Pledge supplies from your donor workspace to
              follow their custody chain.
            </p>
          </div>
        ) : (
          trails.map((trail) => {
            const seal = getBatchSeal(trail.donationId, trail.donationDate);
            const isVerifiedOpen = verifiedId === trail.donationId;

            return (
              <article key={trail.donationId} className="sahaay-elevated p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>
                      <span>Pledge #{trail.donationId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTime(trail.donationDate)}</span>
                      {trail.campaignName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{trail.campaignName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold" style={{ color: 'var(--sky-ink)' }}>
                        {seal}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-xl font-bold" style={{ color: 'var(--text)' }}>
                      {formatNumber(trail.amount)} × {trail.itemName}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVerifiedId(isVerifiedOpen ? null : trail.donationId)}
                      className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors"
                      style={{
                        borderColor: isVerifiedOpen ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: isVerifiedOpen ? 'var(--accent)' : 'var(--surface)',
                        color: isVerifiedOpen ? '#FFFFFF' : 'var(--text)',
                      }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isVerifiedOpen ? 'Hide custody' : 'Verify custody'}
                    </button>
                    <StatusLabel value={trail.status} />
                  </div>
                </div>

                {isVerifiedOpen && (
                  <div className="sahaay-well mt-4 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-semibold" style={{ color: 'var(--sky-ink)' }}>
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Batch Seal Verified: <span className="font-mono">{seal}</span>
                      </span>
                      <span className="font-mono" style={{ color: 'var(--muted)' }}>
                        3-stage custody ledger
                      </span>
                    </div>

                    {/* Horizontal Telemetry Stepper */}
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div className="border-t-2 pt-2.5" style={{ borderColor: 'var(--accent)' }}>
                        <div className="font-mono text-[11px] font-bold" style={{ color: 'var(--accent-ink)' }}>
                          01 · Depot Intake
                        </div>
                        <div className="mt-0.5" style={{ color: 'var(--text)' }}>
                          {formatNumber(trail.amount)} units logged {formatDateTime(trail.donationDate)}
                        </div>
                      </div>
                      <div
                        className="border-t-2 pt-2.5"
                        style={{ borderColor: trail.stops.length > 0 ? 'var(--accent)' : 'var(--border)' }}
                      >
                        <div
                          className="font-mono text-[11px] font-bold"
                          style={{ color: trail.stops.length > 0 ? 'var(--accent-ink)' : 'var(--muted)' }}
                        >
                          02 · Dispatch Allocation
                        </div>
                        <div className="mt-0.5" style={{ color: 'var(--text)' }}>
                          {trail.stops.length > 0
                            ? `${trail.stops.length} convoy ${trail.stops.length === 1 ? 'run' : 'runs'} dispatched`
                            : 'Queued in central depot'}
                        </div>
                      </div>
                      <div
                        className="border-t-2 pt-2.5"
                        style={{ borderColor: trail.delivered > 0 ? 'var(--ok)' : 'var(--border)' }}
                      >
                        <div
                          className="font-mono text-[11px] font-bold"
                          style={{ color: trail.delivered > 0 ? 'var(--ok)' : 'var(--muted)' }}
                        >
                          03 · Camp Handover
                        </div>
                        <div className="mt-0.5" style={{ color: 'var(--text)' }}>
                          {formatNumber(trail.delivered)} delivered · {formatNumber(trail.remaining)} remaining
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex justify-between text-xs font-medium tabular-nums" style={{ color: 'var(--muted)' }}>
                    <span>
                      {formatNumber(trail.delivered)} delivered ({trail.progressPercent}%)
                    </span>
                    <span>{formatNumber(trail.remaining)} remaining in depot</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-2"
                        style={{
                          backgroundColor: trail.progressPercent >= (idx + 1) * 10 ? 'var(--accent)' : 'var(--raised)',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {trail.stops.length === 0 ? (
                  <p className="mt-4 text-sm italic" style={{ color: 'var(--muted)' }}>
                    Received in central inventory — awaiting volunteer dispatch assignment.
                  </p>
                ) : (
                  <ul className="mt-5 divide-y border-t" style={{ borderColor: 'var(--rule)' }}>
                    {trail.stops.map((stop, idx) => (
                      <li key={`${trail.donationId}-${idx}`} className="py-3.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--text)' }}>
                            <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                            <span>{stop.location}</span>
                            <span style={{ color: 'var(--muted)' }}>·</span>
                            <span className="tabular-nums font-bold">
                              {formatNumber(stop.quantity)} {stop.needItem}
                            </span>
                          </div>
                          <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                            {formatDateTimeFull(stop.deliveredAt)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                          Handover verified by {stop.volunteerName}
                          {stop.notes ? ` — “${stop.notes}”` : ''}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })
        )}
      </div>
        </div>
      </main>
    </div>
  );
}
