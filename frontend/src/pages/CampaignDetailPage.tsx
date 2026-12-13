import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useMemo } from 'react';
import { formatDateTime, formatINR, formatNumber } from '../api/client';
import { EditorialImage, getCampaignImage, getSiteConditionFeed } from '../components/EditorialImage';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { AtlasData, Campaign, User } from '../types/donum';

interface CampaignDetailPageProps {
  campaignId: number;
  campaigns: Campaign[];
  atlas: AtlasData | null;
  user: User | null;
  navigate: (to: AppRoute) => void;
  goBack: () => void;
  goForward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onSelectCampaignForDonation: (campaignId: number) => void;
}

export function CampaignDetailPage({
  campaignId,
  campaigns,
  atlas,
  user,
  navigate,
  goBack,
  goForward,
  canGoBack,
  canGoForward,
  onSelectCampaignForDonation,
}: CampaignDetailPageProps) {
  const index = useMemo(() => campaigns.findIndex((c) => c.campaignId === campaignId), [campaigns, campaignId]);
  const campaign = index >= 0 ? campaigns[index] : undefined;

  const prevCampaign = index > 0 ? campaigns[index - 1] : null;
  const nextCampaign = index >= 0 && index < campaigns.length - 1 ? campaigns[index + 1] : null;

  const linkedNeeds = useMemo(() => {
    if (!atlas || !campaign) return [];
    return atlas.needs.filter((n) => n.campaignName === campaign.name);
  }, [atlas, campaign]);

  if (!campaign) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="sahaay-elevated p-10 text-center">
          <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>
            Campaign not found
          </h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            The requested relief drive could not be located.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {canGoBack && (
              <button type="button" onClick={goBack} className="sahaay-btn-secondary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs">
                <ChevronLeft className="h-4 w-4" />
                Previous page
              </button>
            )}
            <button type="button" onClick={() => navigate('/campaigns')} className="sahaay-btn-primary px-5 py-2.5 text-xs">
              Browse all campaigns
            </button>
          </div>
        </div>
      </main>
    );
  }

  const imageSrc = getCampaignImage(campaign.campaignId, campaign.name, Math.max(0, index));
  const conditionFeed = getSiteConditionFeed(
    linkedNeeds[0]?.location || campaign.name,
    'need'
  );
  const headerBg = campaign.status === 'Completed' ? '#163d2d' : '#6e0f1c';
  const circleBg = campaign.status === 'Completed' ? '#1f543e' : '#871828';

  const handleContribute = () => {
    onSelectCampaignForDonation(campaign.campaignId);
    if (user && (user.role === 'Donor' || user.role === 'Admin')) {
      navigate('/donor');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* Editorial Crimson / Forest Hero Showcase holding the Campaign Photograph */}
      <section className="relative overflow-hidden px-4 pb-24 pt-10 text-white sm:px-6 lg:px-8" style={{ backgroundColor: headerBg }}>
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full opacity-55" style={{ backgroundColor: circleBg }} />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full opacity-40" style={{ backgroundColor: circleBg }} />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          {/* Top Navigation Bar inside Detail View */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => (canGoBack ? goBack() : navigate('/campaigns'))}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous page
              </button>
              {canGoForward && (
                <button
                  type="button"
                  onClick={goForward}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Next page
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/campaigns')}
                className="rounded-full px-3.5 py-2 text-xs font-medium text-white/80 transition-colors hover:text-white hover:underline"
              >
                All 8 campaigns
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevCampaign}
                onClick={() => prevCampaign && navigate(`/campaign/${prevCampaign.campaignId}`)}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/25 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Prev Drive
              </button>
              <button
                type="button"
                disabled={!nextCampaign}
                onClick={() => nextCampaign && navigate(`/campaign/${nextCampaign.campaignId}`)}
                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/25 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next Drive
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            {/* Left Copy & Mission Actions */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141210]">
                  {campaign.status}
                </span>
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#ffb4ba]">
                  {campaign.orgName}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                {campaign.name}
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85">
                {campaign.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 font-mono text-xs text-white/75">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#ffb4ba]" />
                  {formatDateTime(campaign.startDate)} – {formatDateTime(campaign.endDate)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#4ade80]" />
                  Section 80G Verified Trail
                </span>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {campaign.status === 'Active' && (
                  <button
                    type="button"
                    onClick={handleContribute}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-[#141210] shadow-xl transition-transform hover:-translate-y-0.5"
                  >
                    <HeartHandshake className="h-4 w-4 text-[#8a1220]" />
                    Donate to this campaign
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/atlas')}
                  className="inline-flex items-center gap-2 rounded-full border border-white/60 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <MapPin className="h-4 w-4" />
                  Inspect India Atlas
                </button>
              </div>
            </div>

            {/* Right Framed Campaign Photograph inside Detail View */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[28px] border-4 border-white/90 bg-black/30 shadow-[0_28px_60px_rgba(0,0,0,0.45)]">
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <EditorialImage
                    src={imageSrc}
                    alt={`${campaign.name} active relief operation`}
                    fallbackTitle={campaign.name}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#ffb4ba]">
                          Campaign #{String(campaign.campaignId).padStart(2, '0')} · {conditionFeed.regionLabel}
                        </div>
                        <div className="mt-1 font-display text-xl font-bold">{campaign.orgName}</div>
                      </div>
                      <div className="rounded-2xl bg-black/55 px-4 py-2 text-right backdrop-blur-md">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-white/70">Funded</div>
                        <div className="font-display text-lg font-bold tabular-nums text-[#4ade80]">
                          {campaign.progressPercent}%
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curved Wave -> Warm Parchment Details Body */}
      <main className="relative px-4 pb-16 pt-2 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--parchment)' }}>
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

        <div className="relative z-10 mx-auto -mt-10 max-w-7xl">
          {/* Unified Telemetry Strip */}
          <section className="sahaay-elevated grid grid-cols-2 overflow-hidden sm:grid-cols-4">
            <div className="border-b border-r p-5 sm:border-b-0" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Verified cash raised
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatINR(campaign.raisedAmount)}
              </div>
            </div>
            <div className="border-b p-5 sm:border-b-0 sm:border-r" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Mission target
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                {formatINR(campaign.targetAmount)}
              </div>
            </div>
            <div className="border-r p-5" style={{ borderColor: 'var(--rule)' }}>
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Funding completion
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--accent-ink)' }}>
                {campaign.progressPercent}%
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                Confirmed gifts
              </div>
              <div className="mt-2 font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
                {formatNumber(campaign.donationCount)}
              </div>
            </div>
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Left: Ground Needs & Field Telemetry */}
            <section className="sahaay-elevated p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>
                    Active Camp Needs &amp; Field Dispatch
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                    Ground requirements linked to {campaign.name} and synced with nearby relief warehouses.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent-ink)' }}>
                  {linkedNeeds.length} active locations
                </span>
              </div>

              {linkedNeeds.length === 0 ? (
                <div className="sahaay-well mt-6 p-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--ok)' }} />
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        All scheduled camp supply quotas are on track
                      </div>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                        Funds allocated to this drive go directly to {campaign.orgName} regional procurement, long-term
                        rehabilitation kits, and verified logistics handovers.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {linkedNeeds.map((need) => (
                    <div key={need.requirementId} className="sahaay-well p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-base font-bold" style={{ color: 'var(--text)' }}>
                            {need.itemName}
                          </div>
                          <div className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                            {need.location} · {formatNumber(need.remaining)} units still needed
                          </div>
                        </div>
                        <StatusLabel value={need.urgency} />
                      </div>

                      <div className="mt-3 grid grid-cols-10 gap-1">
                        {Array.from({ length: 10 }).map((_, bIdx) => (
                          <div
                            key={bIdx}
                            className="h-2 rounded-full"
                            style={{
                              backgroundColor:
                                need.fulfillmentPercent >= (bIdx + 1) * 10 ? 'var(--accent)' : 'var(--surface)',
                            }}
                          />
                        ))}
                      </div>

                      {need.bestDepot && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs" style={{ color: 'var(--muted)' }}>
                          <span className="inline-flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5" style={{ color: 'var(--sky)' }} />
                            Nearest Depot: {need.bestDepot.warehouseName} ({need.bestDepot.distanceKm} km · ETA{' '}
                            {need.bestDepot.etaHours}h)
                          </span>
                          <span style={{ color: 'var(--ok)' }}>{need.bestDepot.coveragePercent}% stock ready</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Right: Mission Briefing & Fast Allocation Card */}
            <aside className="space-y-6 lg:col-span-5">
              <div className="sahaay-panel p-6 sm:p-8">
                <h2 className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>
                  Funding Progress
                </h2>
                <div className="mt-4 flex items-baseline justify-between font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                  <span>{formatINR(campaign.raisedAmount)} raised</span>
                  <span>Goal {formatINR(campaign.targetAmount)}</span>
                </div>
                <div className="mt-2 grid grid-cols-10 gap-1.5">
                  {Array.from({ length: 10 }).map((_, bIdx) => (
                    <div
                      key={bIdx}
                      className="h-2.5 rounded-full"
                      style={{
                        backgroundColor:
                          campaign.progressPercent >= (bIdx + 1) * 10
                            ? campaign.status === 'Completed'
                              ? 'var(--ok)'
                              : 'var(--accent)'
                            : 'var(--raised)',
                      }}
                    />
                  ))}
                </div>

                <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--rule)' }}>
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                    Ground Weather &amp; Access Snapshot
                  </div>
                  <div className="mt-2 text-sm font-bold" style={{ color: 'var(--text)' }}>
                    {conditionFeed.conditionHeadline}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 font-mono text-xs" style={{ color: 'var(--muted)' }}>
                    <span>{conditionFeed.weatherMetric}</span>
                    <span>·</span>
                    <span>{conditionFeed.accessStatus}</span>
                    <span>·</span>
                    <span>{conditionFeed.activeTeams}</span>
                  </div>
                </div>

                {campaign.status === 'Active' ? (
                  <button
                    type="button"
                    onClick={handleContribute}
                    className="sahaay-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 px-5 py-3 text-sm"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    Support {campaign.orgName}
                  </button>
                ) : (
                  <div
                    className="mt-6 rounded-xl px-4 py-3 text-center text-xs font-bold"
                    style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
                  >
                    Campaign target 100% achieved &amp; closed
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
