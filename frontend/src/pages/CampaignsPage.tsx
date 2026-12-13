import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatDateTime, formatINR, formatNumber } from '../api/client';
import { EditorialImage, getCampaignImage } from '../components/EditorialImage';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { Campaign, User } from '../types/donum';

interface CampaignsPageProps {
  campaigns: Campaign[];
  user: User | null;
  navigate: (to: AppRoute) => void;
  onSelectCampaignForDonation: (campaignId: number) => void;
}

export function CampaignsPage({
  campaigns,
  user,
  navigate,
  onSelectCampaignForDonation,
}: CampaignsPageProps) {
  const [filter, setFilter] = useState<'All' | 'Active' | 'Completed'>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (filter !== 'All' && c.status !== filter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.orgName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [campaigns, filter, query]);

  const totalTarget = filtered.reduce((s, c) => s + c.targetAmount, 0);
  const totalRaised = filtered.reduce((s, c) => s + c.raisedAmount, 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalRaised / totalTarget) * 100)) : 0;

  const handleDonateClick = (campaignId: number) => {
    onSelectCampaignForDonation(campaignId);
    if (user && (user.role === 'Donor' || user.role === 'Admin')) {
      navigate('/donor');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* Jewel Crimson Editorial Header Band */}
      <section className="relative overflow-hidden bg-[#6e0f1c] px-4 pb-24 pt-12 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-[#871828] opacity-60" />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full bg-[#871828] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb4ba]">
              Verified Partner Operations
            </span>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Active Relief Campaigns
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
              Track funding milestones and direct resources across verified NGO disaster missions with instant Section
              80G custody trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search campaigns or NGOs..."
                className="w-64 rounded-full border border-white/25 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/55 backdrop-blur-md focus:border-white focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-full border border-white/25 bg-black/20 p-1 backdrop-blur-md">
              {(['All', 'Active', 'Completed'] as const).map((tab) => {
                const active = filter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className="rounded-full px-4 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: active ? '#ffffff' : 'transparent',
                      color: active ? '#6e0f1c' : 'rgba(255,255,255,0.85)',
                    }}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Curved Wave -> Obsidian Showcase Grid (#0f0f0f) */}
      <section className="relative bg-[#0f0f0f] px-4 pb-24 pt-4 text-white sm:px-6 lg:px-8">
        <svg
          className="pointer-events-none absolute -top-14 left-0 block h-16 w-full"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,42.7C672,32,768,32,864,42.7C960,53,1056,75,1152,80C1248,85,1344,75,1392,69.3L1440,64L1440,100L1392,100C1344,100,1248,100,1152,100C1056,100,960,100,864,100C768,100,672,100,576,100C480,100,384,100,288,100C192,100,96,100,48,100L0,100Z"
            fill="#0f0f0f"
          />
        </svg>

        <div className="mx-auto max-w-7xl">
          {/* Obsidian Glass Portfolio Summary */}
          {filtered.length > 0 && (
            <div className="mb-20 grid overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04] backdrop-blur-md sm:grid-cols-3">
              <div className="border-b border-white/10 p-6 sm:border-b-0 sm:border-r">
                <div className="text-xs font-medium text-white/60">Matching relief drives</div>
                <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                  {formatNumber(filtered.length)}
                </div>
              </div>
              <div className="border-b border-white/10 p-6 sm:border-b-0 sm:border-r">
                <div className="text-xs font-medium text-white/60">Combined verified funds</div>
                <div className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                  {formatINR(totalRaised)}
                </div>
              </div>
              <div className="p-6">
                <div className="flex justify-between text-xs font-medium text-white/60">
                  <span>Portfolio funding velocity</span>
                  <span className="font-mono font-bold tabular-nums text-[#ffb4ba]">{overallPct}%</span>
                </div>
                <div className="mt-3 grid grid-cols-10 gap-1.5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-2.5 rounded-full"
                      style={{
                        backgroundColor: overallPct >= (idx + 1) * 10 ? '#ff8259' : 'rgba(255,255,255,0.12)',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-12 text-center">
              <p className="text-sm font-medium text-white/70">No campaigns match your current filter.</p>
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-20 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c, idx) => (
                <article
                  key={c.campaignId}
                  className="relative flex flex-col justify-between rounded-[28px] bg-white px-7 pb-7 pt-24 text-[#141210] shadow-[0_22px_50px_rgba(0,0,0,0.4)] transition-transform duration-300 hover:-translate-y-1.5"
                >
                  {/* Overhanging circular mission medallion */}
                  <button
                    type="button"
                    onClick={() => navigate(`/campaign/${c.campaignId}`)}
                    aria-label={`View ${c.name} details`}
                    className="absolute -top-14 left-1/2 h-32 w-32 -translate-x-1/2 overflow-hidden rounded-full border-4 border-white bg-[#1a1a1a] shadow-[0_18px_32px_rgba(0,0,0,0.45)] focus:outline-none"
                  >
                    <EditorialImage
                      src={getCampaignImage(c.campaignId, c.name, idx)}
                      alt={`${c.name} humanitarian mission`}
                      fallbackTitle={c.orgName}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
                    />
                  </button>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#8a1220]">
                        {c.orgName}
                      </span>
                      <StatusLabel value={c.status} />
                    </div>

                    <div className="mt-2 font-display text-2xl font-bold tabular-nums text-[#141210]">
                      {formatINR(c.raisedAmount)}
                    </div>
                    <h2 className="mt-2 text-lg font-bold leading-snug text-[#141210]">
                      <button
                        type="button"
                        onClick={() => navigate(`/campaign/${c.campaignId}`)}
                        className="text-left hover:text-[#8a1220] hover:underline focus:outline-none"
                      >
                        {c.name}
                      </button>
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#625b52]">{c.description}</p>
                  </div>

                  <div className="mt-6 border-t border-[#ece6dc] pt-4">
                    <div className="flex items-baseline justify-between font-mono text-xs tabular-nums text-[#625b52]">
                      <span>{c.progressPercent}% funded</span>
                      <span>Target {formatINR(c.targetAmount)}</span>
                    </div>

                    <div className="mt-2 grid grid-cols-10 gap-1">
                      {Array.from({ length: 10 }).map((_, bIdx) => (
                        <div
                          key={bIdx}
                          className="h-2 rounded-full"
                          style={{
                            backgroundColor:
                              c.progressPercent >= (bIdx + 1) * 10
                                ? c.status === 'Completed'
                                  ? '#15803d'
                                  : '#8a1220'
                                : '#efe9e0',
                          }}
                        />
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-medium tabular-nums text-[#625b52]">
                        {formatNumber(c.donationCount)} gifts · Ends {formatDateTime(c.endDate)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/campaign/${c.campaignId}`)}
                          className="rounded-full border border-[#d6cdc0] px-4 py-2 text-xs font-bold text-[#141210] transition-colors hover:border-[#8a1220] hover:text-[#8a1220] whitespace-nowrap shrink-0"
                        >
                          Inspect
                        </button>
                        {c.status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => handleDonateClick(c.campaignId)}
                            className="rounded-full bg-[#141210] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#8a1220] whitespace-nowrap shrink-0"
                          >
                            Donate now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
