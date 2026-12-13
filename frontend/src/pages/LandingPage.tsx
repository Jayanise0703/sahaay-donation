import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Compass,
  Droplets,
  HeartPulse,
  Home,
  MapPin,
  Mountain,
  ShieldCheck,
  Siren,
  Truck,
  Utensils,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { formatINR, formatNumber } from '../api/client';
import { CAMPAIGN_IMAGES, EditorialImage, getCampaignImage } from '../components/EditorialImage';
import type { AppRoute } from '../components/Navbar';
import { ReliefAtlasMap } from '../components/ReliefAtlasMap';
import type { AdminStats, AtlasData, Campaign, User } from '../types/donum';

interface LandingPageProps {
  campaigns: Campaign[];
  stats: AdminStats | null;
  atlas: AtlasData | null;
  user: User | null;
  navigate: (to: AppRoute) => void;
  onSelectCampaignForDonation: (campaignId: number) => void;
}

const HERO_SPOTLIGHTS = [
  {
    id: 'assam',
    tabLabel: 'Assam Floods',
    kicker: 'Emergency Corridor 01 · Brahmaputra Basin',
    titleLead: 'Direct relief where',
    titleEmphasis: 'every hour matters.',
    description:
      'Flat-bottom boat convoys, purified water jerrycans, and audited camp handovers dispatched live from Guwahati regional hubs.',
    bg: '#6e0f1c',
    circle: '#871828',
    accentTint: '#ffb4ba',
    ctaTextColor: '#6e0f1c',
    image: CAMPAIGN_IMAGES.heroSunsetRun,
    imageAlt: 'Smiling children running through sunlit community street supported by Sahaay relief',
    captionTitle: 'Nagaon & Barpeta Relief Boats',
    captionSub: '14 response crews syncing purified water & dry rations',
  },
  {
    id: 'wayanad',
    tabLabel: 'Wayanad Rehab',
    kicker: 'Reconstruction Corridor 02 · Western Ghats',
    titleLead: 'Rebuild homes with',
    titleEmphasis: 'verified custody.',
    description:
      'Timber-and-brick resilient housing, hill medical triage units, and prefabricated shelter kits routed cleanly from Kochi Depot.',
    bg: '#163d2d',
    circle: '#1f543e',
    accentTint: '#86efac',
    ctaTextColor: '#163d2d',
    image: CAMPAIGN_IMAGES.wayanad,
    imageAlt: 'Community home reconstruction and hillside rehabilitation in Wayanad',
    captionTitle: 'Meppadi & Chooralmala Rehab',
    captionSub: '9 medical & civil engineering teams on site',
  },
  {
    id: 'chamoli',
    tabLabel: 'Chamoli Winter',
    kicker: 'Alpine Corridor 03 · Garhwal Himalayas',
    titleLead: 'Thermal shelter at',
    titleEmphasis: 'high altitude.',
    description:
      'Solar-heated geodesic shelter domes and high-altitude thermal blankets palletized in Delhi NCR for sub-zero ridge settlements.',
    bg: '#123f5e',
    circle: '#1c5378',
    accentTint: '#93c5fd',
    ctaTextColor: '#123f5e',
    image: CAMPAIGN_IMAGES.winter,
    imageAlt: 'High-altitude winter shelter and thermal blanket distribution',
    captionTitle: 'Chamoli & Joshimath Shelters',
    captionSub: '7 alpine rescue units powering overnight warmth',
  },
  {
    id: 'manipur',
    tabLabel: 'Manipur Aid',
    kicker: 'Relief Corridor 04 · Imphal Valley',
    titleLead: 'Steady dignity for',
    titleEmphasis: 'displaced families.',
    description:
      'Clean hygiene kits, solar lighting, and verified family ration allocations confirmed by camp volunteers in real time.',
    bg: '#2e1c12',
    circle: '#442a1b',
    accentTint: '#fdba74',
    ctaTextColor: '#2e1c12',
    image: CAMPAIGN_IMAGES.manipur,
    imageAlt: 'Field relief coordinator verifying family supply kits in Manipur',
    captionTitle: 'Imphal & Churachandpur Camps',
    captionSub: '11 camp coordinators logging verified arrivals',
  },
] as const;

const CORRIDOR_ACCORDION = [
  {
    id: 'assam-corridor',
    title: 'Assam Floods',
    sub: 'Water purification & boat ration shuttles across Nagaon',
    image: CAMPAIGN_IMAGES.flood,
    icon: Droplets,
    campaignId: 1,
  },
  {
    id: 'wayanad-corridor',
    title: 'Wayanad Rehab',
    sub: 'Hillside shelter rebuilds & trauma medical units',
    image: CAMPAIGN_IMAGES.wayanad,
    icon: Home,
    campaignId: 2,
  },
  {
    id: 'manipur-corridor',
    title: 'Manipur Aid',
    sub: 'Dignity hygiene kits, bedding & community camp reserves',
    image: CAMPAIGN_IMAGES.manipur,
    icon: ShieldCheck,
    campaignId: 3,
  },
  {
    id: 'bihar-corridor',
    title: 'Bihar Nutrition',
    sub: 'Maternal & pediatric fortified nourishment packs',
    image: CAMPAIGN_IMAGES.bihar,
    icon: HeartPulse,
    campaignId: 4,
  },
  {
    id: 'odisha-corridor',
    title: 'Odisha Meals',
    sub: 'Daily hot mid-day kitchens for rural coastal blocks',
    image: CAMPAIGN_IMAGES.odisha,
    icon: Utensils,
    campaignId: 5,
  },
  {
    id: 'chamoli-corridor',
    title: 'Chamoli Winter',
    sub: 'Sub-zero solar geodesic domes & heavy thermal blankets',
    image: CAMPAIGN_IMAGES.winter,
    icon: Mountain,
    campaignId: 8,
  },
];

const GALLERY_LEFT = [
  {
    image: CAMPAIGN_IMAGES.condAssam,
    title: 'Nagaon Boat Convoy',
    sub: 'Live Field Cam · 6 mins ago',
  },
  {
    image: CAMPAIGN_IMAGES.condWayanad,
    title: 'Meppadi Health Camp',
    sub: 'Western Ghats Triage Unit',
  },
];

const GALLERY_MIDDLE = [
  {
    image: CAMPAIGN_IMAGES.heroCommunity,
    title: 'Community Continuity',
    sub: 'Direct family support across 6 regional corridors',
  },
  {
    image: CAMPAIGN_IMAGES.condUttarakhand,
    title: 'Garhwal Winter Domes',
    sub: 'Solar-lit alpine relief staging',
  },
  {
    image: CAMPAIGN_IMAGES.condManipur,
    title: 'Imphal Valley Hall',
    sub: 'Volunteers sealing verified family ration packs',
  },
];

const GALLERY_RIGHT = [
  {
    image: CAMPAIGN_IMAGES.bihar,
    title: 'Kosi-Mithila Nutrition',
    sub: 'Anganwadi pediatric kits',
  },
  {
    image: CAMPAIGN_IMAGES.odisha,
    title: 'Koraput Mid-Day Kitchens',
    sub: 'Fresh hot meals dispatched daily',
  },
];

const FIELD_VOICES = [
  {
    image: CAMPAIGN_IMAGES.condAssam,
    name: 'Jayani',
    role: 'Operations Lead · Command Hub',
    quote:
      'Every warehouse shortfall automatically ranks by urgency and distance so Guwahati and Kolkata convoys move within the hour.',
  },
  {
    image: CAMPAIGN_IMAGES.heroCommunity,
    name: 'Hailey',
    role: 'Verified Donor · Section 80G Trail',
    quote:
      'Instead of guessing where funds went, I can trace my batch seal from depot staging straight to the district shelter handover.',
  },
  {
    image: CAMPAIGN_IMAGES.condManipur,
    name: 'Hazel',
    role: 'Field Dispatch · Camp Coordinator',
    quote:
      'Logging incoming crates takes seconds at the camp gate and immediately updates live stock coverage across the relief atlas.',
  },
  {
    image: CAMPAIGN_IMAGES.condUttarakhand,
    name: 'Chamoli Base Team',
    role: 'Garhwal Alpine Unit',
    quote:
      'Pre-staged thermal blankets and insulated shelter domes arrived ahead of the first frost drop thanks to automated depot matching.',
  },
];

const CALC_OPTIONS = [
  { id: 'water', label: 'Clean Water', cost: 40, unit: 'jerrycans of purified water (20 L)' },
  { id: 'hygiene', label: 'Hygiene Kits', cost: 450, unit: 'family sanitation & hygiene kits' },
  { id: 'shelter', label: 'Tarpaulin Sheets', cost: 900, unit: 'reinforced emergency shelter sheets' },
  { id: 'blankets', label: 'Thermal Blankets', cost: 650, unit: 'all-weather relief blankets' },
];

const QUICK_AMOUNTS = [1000, 2500, 5000, 15000];

export function LandingPage({
  campaigns,
  stats,
  atlas,
  user,
  navigate,
  onSelectCampaignForDonation,
}: LandingPageProps) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeCorridorIdx, setActiveCorridorIdx] = useState(0);
  const [calcItemId, setCalcItemId] = useState('water');
  const [calcAmount, setCalcAmount] = useState<string>('2500');

  const currentHero = HERO_SPOTLIGHTS[heroIdx];
  const selectedOption = CALC_OPTIONS.find((o) => o.id === calcItemId) ?? CALC_OPTIONS[0];
  const numericAmount = Math.max(0, Number(calcAmount) || 0);
  const units = Math.floor(numericAmount / selectedOption.cost);

  const priorityCampaigns = useMemo(() => {
    const active = campaigns.filter((c) => c.status === 'Active');
    return (active.length >= 4 ? active : campaigns).slice(0, 4);
  }, [campaigns]);

  const activeNeedTotalUnits = useMemo(() => {
    if (!atlas) return 0;
    return atlas.needs.reduce((s, n) => s + n.remaining, 0);
  }, [atlas]);

  const handleNextHero = () => setHeroIdx((i) => (i + 1) % HERO_SPOTLIGHTS.length);
  const handlePrevHero = () => setHeroIdx((i) => (i - 1 + HERO_SPOTLIGHTS.length) % HERO_SPOTLIGHTS.length);

  const handleDonateCampaign = (campaignId: number) => {
    onSelectCampaignForDonation(campaignId);
    navigate(user && (user.role === 'Donor' || user.role === 'Admin') ? '/donor' : '/login');
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. COLOR-MORPHING FULL-VIEWPORT ARCH HERO */}
      <motion.section
        animate={{ backgroundColor: currentHero.bg }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex min-h-[calc(100vh-4rem)] flex-col justify-center overflow-hidden pb-16 pt-10 text-white lg:py-16"
      >
        {/* Ambient morphing background depth circles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <motion.div
            animate={{ backgroundColor: currentHero.circle }}
            transition={{ duration: 0.7 }}
            className="absolute -left-[18vw] top-1/2 h-[62vw] w-[62vw] max-h-[860px] max-w-[860px] -translate-y-1/2 rounded-full opacity-55"
          />
          <motion.div
            animate={{ backgroundColor: currentHero.circle }}
            transition={{ duration: 0.7 }}
            className="absolute -right-[8vw] top-1/2 h-[44vw] w-[44vw] max-h-[640px] max-w-[640px] -translate-y-1/2 rounded-full opacity-35"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Top-right mission switcher tabs */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
              {currentHero.kicker}
            </span>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Featured relief spotlights">
              {HERO_SPOTLIGHTS.map((item, idx) => {
                const active = idx === heroIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHeroIdx(idx)}
                    className="rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-300 whitespace-nowrap"
                    style={{
                      backgroundColor: active ? '#ffffff' : 'rgba(255,255,255,0.14)',
                      color: active ? currentHero.ctaTextColor : '#ffffff',
                      boxShadow: active ? '0 10px 24px rgba(0,0,0,0.22)' : 'none',
                    }}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Expressive Editorial Copy */}
            <div className="lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentHero.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                >
                  <h1
                    className="font-display font-bold tracking-tight text-white"
                    style={{
                      fontSize: 'clamp(2.65rem, 4.7vw, 4.4rem)',
                      lineHeight: 1.04,
                      letterSpacing: '-0.025em',
                    }}
                  >
                    {currentHero.titleLead}{' '}
                    <span className="italic font-semibold" style={{ color: currentHero.accentTint }}>
                      {currentHero.titleEmphasis}
                    </span>
                  </h1>

                  <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                    {currentHero.description}
                  </p>
                </motion.div>
              </AnimatePresence>

              {/* Dual Hero Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate(user ? (user.role === 'Donor' ? '/donor' : '/campaigns') : '/register')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold shadow-[0_16px_34px_rgba(0,0,0,0.28)] transition-transform duration-200 hover:-translate-y-1 whitespace-nowrap"
                  style={{ color: currentHero.ctaTextColor }}
                >
                  {user ? 'Open workspace' : 'Start donating'}
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('sahaay-live-atlas');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                    else navigate('/atlas');
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/75 bg-transparent px-7 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-1 hover:bg-white/10 whitespace-nowrap"
                >
                  Inspect live India map
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Slide Prev / Next Arrows + Counter */}
              <div className="mt-8 flex items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePrevHero}
                    aria-label="Previous relief highlight"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#141210] shadow-lg transition-transform hover:scale-105"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextHero}
                    aria-label="Next relief highlight"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#141210] shadow-lg transition-transform hover:scale-105"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <span className="font-mono text-xs font-semibold tracking-widest text-white/75 tabular-nums">
                  {String(heroIdx + 1).padStart(2, '0')} / {String(HERO_SPOTLIGHTS.length).padStart(2, '0')}
                </span>
              </div>

              {/* Grounded 3-Stat Telemetry Strip */}
              {stats && (
                <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/20 pt-6">
                  <div>
                    <div className="font-display text-2xl font-bold tabular-nums text-white sm:text-3xl">
                      {formatINR(stats.totalCashRaised)}
                    </div>
                    <div className="mt-1 text-xs font-medium text-white/70">Verified cash relief</div>
                  </div>
                  <div className="border-l border-white/20 pl-4">
                    <div className="font-display text-2xl font-bold tabular-nums text-white sm:text-3xl">
                      {formatNumber(stats.activeCampaigns)}
                    </div>
                    <div className="mt-1 text-xs font-medium text-white/70">Active relief drives</div>
                  </div>
                  <div className="border-l border-white/20 pl-4">
                    <div
                      className="font-display text-2xl font-bold tabular-nums sm:text-3xl"
                      style={{ color: currentHero.accentTint }}
                    >
                      {formatNumber(stats.pendingRequirements)}
                    </div>
                    <div className="mt-1 text-xs font-medium text-white/70">Open camp corridors</div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Sculptural Tall Arch Frame + Trust Seal Medallions */}
            <div className="flex flex-col items-center justify-center gap-6 lg:col-span-6 lg:flex-row lg:justify-end">
              <div className="sahaay-arch-mask relative h-[430px] w-[285px] overflow-hidden bg-black/30 sm:h-[520px] sm:w-[340px] lg:h-[560px] lg:w-[375px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentHero.id}
                    initial={{ opacity: 0.25, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.25 }}
                    transition={{ duration: 0.45 }}
                    className="h-full w-full"
                  >
                    <EditorialImage
                      src={currentHero.image}
                      alt={currentHero.imageAlt}
                      fallbackTitle={currentHero.captionTitle}
                      className="h-full w-full object-cover object-[center_20%]"
                    />
                  </motion.div>
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-white/75">
                    {formatNumber(activeNeedTotalUnits)} units queued
                  </div>
                  <div className="mt-1 font-display text-lg font-bold leading-snug">
                    {currentHero.captionTitle}
                  </div>
                  <p className="mt-0.5 text-xs text-white/80">{currentHero.captionSub}</p>
                </div>
              </div>

              {/* Dual Circular Trust Medallions beside the Arch */}
              <div className="flex flex-row gap-4 lg:flex-col">
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white p-2 text-center text-[#141210] shadow-xl">
                  <ShieldCheck className="h-5 w-5" style={{ color: currentHero.bg }} />
                  <span className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-tight">
                    99.4%
                    <br />
                    Audited
                  </span>
                </div>
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white p-2 text-center text-[#141210] shadow-xl">
                  <Truck className="h-5 w-5" style={{ color: '#f15a29' }} />
                  <span className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-tight">
                    {atlas?.warehouses.length ?? 6} Hubs
                    <br />
                    Synced
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2. OBSIDIAN PRIORITY DRIVES (Elevated Overhanging Cards on #0f0f0f) */}
      <section className="bg-[#0f0f0f] px-4 pb-28 pt-16 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-20 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ff8259]">
                Active Field Allocations
              </span>
              <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Priority Relief Drives
              </h2>
            </div>

            <button
              type="button"
              onClick={() => navigate('/campaigns')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-white transition-all hover:gap-3"
            >
              View all campaigns
              <ArrowRight className="h-4 w-4 text-[#ff8259]" />
            </button>
          </div>

          <div className="grid gap-x-6 gap-y-20 sm:grid-cols-2 lg:grid-cols-4">
            {priorityCampaigns.map((c, idx) => (
              <article
                key={c.campaignId}
                className="relative flex flex-col justify-between rounded-[28px] bg-white px-6 pb-7 pt-24 text-center text-[#141210] shadow-[0_18px_40px_rgba(0,0,0,0.3)] transition-all duration-300 hover:-translate-y-1.5"
              >
                {/* Overhanging circular mission photograph badge */}
                <button
                  type="button"
                  onClick={() => navigate(`/campaign/${c.campaignId}`)}
                  aria-label={`Inspect ${c.name}`}
                  className="absolute -top-14 left-1/2 h-32 w-32 -translate-x-1/2 overflow-hidden rounded-full border-4 border-white bg-[#1a1a1a] shadow-[0_18px_30px_rgba(0,0,0,0.4)] focus:outline-none"
                >
                  <EditorialImage
                    src={getCampaignImage(c.campaignId, c.name, idx)}
                    alt={`${c.name} relief operation`}
                    fallbackTitle={c.orgName}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-110"
                  />
                </button>

                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8a1220]">
                    {c.orgName}
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#141210]">
                    {formatINR(c.raisedAmount)}
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-[#141210]">
                    <button
                      type="button"
                      onClick={() => navigate(`/campaign/${c.campaignId}`)}
                      className="hover:text-[#8a1220] hover:underline focus:outline-none"
                    >
                      {c.name}
                    </button>
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#625b52]">{c.description}</p>
                </div>

                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#625b52] tabular-nums">
                    <span>{c.progressPercent}% funded</span>
                    <span>Target {formatINR(c.targetAmount)}</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, bIdx) => (
                      <div
                        key={bIdx}
                        className="h-1.5 rounded-full"
                        style={{
                          backgroundColor: c.progressPercent >= (bIdx + 1) * 10 ? '#8a1220' : '#efe9e0',
                        }}
                      />
                    ))}
                  </div>

                  <div className="mt-6 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/campaign/${c.campaignId}`)}
                      className="flex-1 rounded-full border border-[#dfd6ca] px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-[#141210] transition-colors hover:border-[#8a1220] hover:text-[#8a1220]"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDonateCampaign(c.campaignId)}
                      className="flex-1 rounded-full bg-[#141210] px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#8a1220]"
                    >
                      Contribute
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CURVED WAVE -> CHARCOAL EXPANDING CORRIDOR HORIZON ACCORDION (#1a1a1a) */}
      <section className="relative bg-[#1a1a1a] px-4 pb-24 pt-12 text-white sm:px-6 lg:px-8">
        <svg
          className="pointer-events-none absolute -top-14 left-0 block h-16 w-full"
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,42.7C672,32,768,32,864,42.7C960,53,1056,75,1152,80C1248,85,1344,75,1392,69.3L1440,64L1440,100L1392,100C1344,100,1248,100,1152,100C1056,100,960,100,864,100C768,100,672,100,576,100C480,100,384,100,288,100C192,100,96,100,48,100L0,100Z"
            fill="#1a1a1a"
          />
        </svg>

        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ff8259]">
              Select A Regional Sector
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Explore Active Relief Corridors
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-white/65">
              Tap any regional horizon to expand ground conditions and open its direct allocation mission.
            </p>
          </div>

          <div className="flex h-[540px] flex-col gap-3 md:h-[460px] md:flex-row">
            {CORRIDOR_ACCORDION.map((item, idx) => {
              const active = idx === activeCorridorIdx;
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveCorridorIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveCorridorIdx(idx);
                    }
                  }}
                  aria-expanded={active}
                  className={`sahaay-corridor-card ${active ? 'is-active' : ''}`}
                  style={{ flex: active ? '6.5 1 0%' : '1 1 0%' }}
                >
                  <EditorialImage
                    src={item.image}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                    style={{
                      background: active
                        ? 'linear-gradient(180deg, rgba(10,10,10,0.08) 25%, rgba(10,10,10,0.88) 100%)'
                        : 'linear-gradient(180deg, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.82) 100%)',
                    }}
                  />

                  <div className="relative z-10 flex items-center justify-between gap-4 p-4 sm:p-5">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/65 backdrop-blur-md text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div
                        className="min-w-0 transition-all duration-500"
                        style={{
                          opacity: active ? 1 : 0,
                          transform: active ? 'translateX(0)' : 'translateX(16px)',
                        }}
                      >
                        <div className="font-display text-lg font-bold text-white truncate">{item.title}</div>
                        <div className="text-xs text-white/80 line-clamp-1">{item.sub}</div>
                      </div>
                    </div>

                    {active && (
                      <div className="hidden shrink-0 items-center gap-2 sm:flex">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/campaign/${item.campaignId}`);
                          }}
                          className="rounded-full border border-white/45 bg-black/45 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDonateCampaign(item.campaignId);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#141210] shadow-md transition-transform hover:scale-105"
                        >
                          Support
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CURVED WAVE -> WARM PARCHMENT FIELD BENTO + LIVE INDIA ATLAS + PURCHASING CALCULATOR */}
      <section
        className="relative px-4 pb-20 pt-14 sm:px-6 lg:px-8"
        style={{ backgroundColor: 'var(--parchment)' }}
      >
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
          {/* Asymmetric 3-Column Documentary Field Gallery */}
          <div className="mb-10 text-center">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: 'var(--crimson)' }}>
              Hover To Inspect Ground Operations
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: 'var(--text)' }}>
              Field Moments Across India
            </h2>
          </div>

          <div className="grid gap-4 md:h-[580px] md:grid-cols-[1fr_1.85fr_1fr] md:overflow-hidden">
            {/* Left tall column */}
            <div className="grid gap-4 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
              {GALLERY_LEFT.map((card) => (
                <div
                  key={card.title}
                  className="group relative h-56 overflow-hidden rounded-2xl shadow-lg md:h-full md:min-h-0"
                >
                  <EditorialImage
                    src={card.image}
                    alt={card.title}
                    fallbackTitle={card.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 text-white opacity-95 transition-opacity group-hover:opacity-100">
                    <span className="font-bold text-sm">{card.title}</span>
                    <span className="text-[11px] text-white/80">{card.sub}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Middle wide 3-stack */}
            <div className="grid gap-4 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
              {GALLERY_MIDDLE.map((card) => (
                <div
                  key={card.title}
                  className="group relative h-52 overflow-hidden rounded-2xl shadow-lg md:h-full md:min-h-0"
                >
                  <EditorialImage
                    src={card.image}
                    alt={card.title}
                    fallbackTitle={card.title}
                    className="absolute inset-0 h-full w-full object-cover object-[center_22%] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/15 to-transparent p-4 text-white opacity-95 transition-opacity group-hover:opacity-100">
                    <span className="font-bold text-sm">{card.title}</span>
                    <span className="text-[11px] text-white/80">{card.sub}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Right tall column */}
            <div className="grid gap-4 md:h-full md:min-h-0 md:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
              {GALLERY_RIGHT.map((card) => (
                <div
                  key={card.title}
                  className="group relative h-56 overflow-hidden rounded-2xl shadow-lg md:h-full md:min-h-0"
                >
                  <EditorialImage
                    src={card.image}
                    alt={card.title}
                    fallbackTitle={card.title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 text-white opacity-95 transition-opacity group-hover:opacity-100">
                    <span className="font-bold text-sm">{card.title}</span>
                    <span className="text-[11px] text-white/80">{card.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive India Relief & Live Condition Atlas */}
          <div id="sahaay-live-atlas" className="relative z-10 mt-16 border-t pt-12" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-ink)' }}>
                  <MapPin className="h-3.5 w-3.5" />
                  Cartographic Telemetry
                </span>
                <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                  Live India Relief &amp; Condition Atlas
                </h2>
                <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                  Select any camp pin or regional warehouse on the map to inspect current ground photos, weather, and supply routes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/atlas')}
                className="sahaay-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-xs whitespace-nowrap shrink-0"
              >
                <Compass className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Open full corridor matrix
              </button>
            </div>

            <ReliefAtlasMap
              atlas={atlas}
              user={user}
              onOpenFullAtlas={() => navigate('/atlas')}
              onActionForNeed={() => {
                if (!user) navigate('/login');
                else if (user.role === 'Volunteer' || user.role === 'Admin') navigate('/volunteer');
                else navigate('/donor');
              }}
            />
          </div>

          {/* Field Purchasing Power Preview + 01/02/03 Routing Flow */}
          <div className="mt-14 grid gap-6 lg:grid-cols-12">
            <div className="sahaay-elevated p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                    Field purchasing power preview
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                    Compare how a single INR gift translates across critical relief kits.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: 'var(--accent-ink)' }}>
                  {formatINR(numericAmount)} allocation
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {CALC_OPTIONS.map((opt) => {
                  const active = calcItemId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCalcItemId(opt.id)}
                      className="rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                        color: active ? '#FFFFFF' : 'var(--muted)',
                      }}
                    >
                      {opt.label} · {formatINR(opt.cost)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:items-end">
                <div>
                  <label htmlFor="sahaay-calc-amount" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Contribution amount (₹)
                  </label>
                  <input
                    id="sahaay-calc-amount"
                    type="number"
                    min={100}
                    step={100}
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(e.target.value)}
                    className="sahaay-input w-full px-3.5 py-2.5 text-sm font-semibold tabular-nums"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCalcAmount(String(amt))}
                      className="rounded-xl border px-3 py-2 font-mono text-xs font-semibold tabular-nums transition-colors"
                      style={{
                        borderColor: Number(calcAmount) === amt ? 'var(--accent)' : 'var(--border)',
                        backgroundColor: Number(calcAmount) === amt ? 'var(--accent-soft)' : 'var(--raised)',
                        color: Number(calcAmount) === amt ? 'var(--accent-ink)' : 'var(--text)',
                      }}
                    >
                      {formatINR(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sahaay-well mt-6 p-5">
                <div className="grid h-28 grid-cols-4 items-end gap-3">
                  {CALC_OPTIONS.map((opt) => {
                    const qty = Math.floor(numericAmount / opt.cost);
                    const maxQty = Math.max(1, Math.floor(numericAmount / 40));
                    const barPct = Math.max(12, Math.min(100, Math.round((qty / maxQty) * 100)));
                    const isSelected = opt.id === calcItemId;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCalcItemId(opt.id)}
                        className="flex h-full flex-col items-center justify-end gap-1.5 text-center"
                      >
                        <span
                          className="font-mono text-xs font-bold tabular-nums"
                          style={{ color: isSelected ? 'var(--accent-ink)' : 'var(--text)' }}
                        >
                          {formatNumber(qty)}
                        </span>
                        <div className="flex w-full max-w-[44px] flex-1 items-end overflow-hidden rounded-t-md" style={{ backgroundColor: 'var(--surface)' }}>
                          <div
                            className="w-full rounded-t-md transition-all duration-200"
                            style={{
                              height: `${barPct}%`,
                              background: isSelected
                                ? 'var(--accent)'
                                : 'linear-gradient(180deg, var(--accent) 0%, var(--accent-track) 100%)',
                              opacity: isSelected ? 1 : 0.45,
                            }}
                          />
                        </div>
                        <span className="w-full truncate text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                          {opt.label.split(' ')[1] || opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t pt-4" style={{ borderColor: 'var(--border)' }}>
                  <div>
                    <div className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                      Selected field output
                    </div>
                    <div className="mt-0.5 text-base font-bold tabular-nums" style={{ color: 'var(--text)' }} aria-live="polite">
                      {units < 1
                        ? 'Increase contribution above unit cost to allocate a full kit.'
                        : `${formatNumber(units)} ${selectedOption.unit}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(user ? '/donor' : '/register')}
                    className="sahaay-btn-primary px-5 py-2.5 text-xs whitespace-nowrap shrink-0"
                  >
                    Allocate gift
                  </button>
                </div>
              </div>
            </div>

            <div className="sahaay-elevated flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                  How Sahaay routes relief
                </h2>
                <ol className="mt-6 space-y-5">
                  <li className="flex gap-3.5">
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--crimson)' }}
                    >
                      01
                    </span>
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        Direct cash or physical goods pledge
                      </div>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                        Cash donations credit campaign targets instantaneously. Physical supplies enter regional depot
                        inventory with a verifiable batch seal.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3.5 border-t pt-4" style={{ borderColor: 'var(--rule)' }}>
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--text)' }}
                    >
                      02
                    </span>
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        Urgency-scored depot matching
                      </div>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                        Field shortages are scored by severity, deficit ratio, and nearest stocked warehouse corridor to
                        prevent idle bottlenecks.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3.5 border-t pt-4" style={{ borderColor: 'var(--rule)' }}>
                    <span
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
                      style={{ backgroundColor: 'var(--raised)', color: 'var(--text)' }}
                    >
                      03
                    </span>
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        Verified camp handover
                      </div>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                        Field volunteers confirm each convoy arrival in real time so donors see the exact camp stop on
                        their Impact Trail.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. OBSIDIAN GLASS FIELD VOICES (#141414) */}
      <section className="bg-[#141414] px-4 py-24 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#4ade80]">
              Verified Network Custody
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Voices From The Relief Network
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FIELD_VOICES.map((voice) => (
              <div
                key={voice.name}
                className="group overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.04] text-center transition-all duration-300 hover:-translate-y-2 hover:border-[#4ade80]/40 hover:bg-white/[0.06]"
              >
                <div className="h-56 w-full overflow-hidden">
                  <EditorialImage
                    src={voice.image}
                    alt={voice.name}
                    fallbackTitle={voice.name}
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="px-5 pb-6 pt-5">
                  <div className="mb-3 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#4ade80]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Role Account
                  </div>
                  <p className="text-sm leading-relaxed text-white/75">&ldquo;{voice.quote}&rdquo;</p>
                  <div className="mt-4 font-bold text-white">{voice.name}</div>
                  <div className="mt-0.5 text-xs text-white/45">{voice.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. DUAL WIDE GRADIENT COMMAND BANNERS */}
      <section className="px-4 pb-24 pt-16 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--ground)' }}>
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-2">
          <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[24px] p-7 text-white shadow-xl">
            <EditorialImage
              src={CAMPAIGN_IMAGES.condAssam}
              alt="Incident Command Room field view"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, rgba(14,12,12,0.92) 0%, rgba(14,12,12,0.68) 48%, rgba(14,12,12,0.2) 100%)',
              }}
            />
            <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md">
              <Siren className="h-5 w-5 text-[#ff8259]" />
            </span>
            <div className="relative z-10 max-w-sm">
              <h3 className="font-display text-2xl font-bold">Live Incident Command Room</h3>
              <p className="mt-2 text-sm text-white/80">
                Inspect active disaster telemetry, urgent camp shortages, and live volunteer arrival logs.
              </p>
              <button
                type="button"
                onClick={() => navigate('/incident/1')}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-[#141210] transition-transform hover:-translate-y-0.5"
              >
                Open Incident #1
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[24px] p-7 text-white shadow-xl">
            <EditorialImage
              src={CAMPAIGN_IMAGES.depot}
              alt="Partner relief campaigns logistics hub"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, rgba(14,12,12,0.92) 0%, rgba(14,12,12,0.68) 48%, rgba(14,12,12,0.2) 100%)',
              }}
            />
            <span className="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md">
              <Truck className="h-5 w-5 text-[#4ade80]" />
            </span>
            <div className="relative z-10 max-w-sm">
              <h3 className="font-display text-2xl font-bold">8 Active Partner Campaigns</h3>
              <p className="mt-2 text-sm text-white/80">
                Browse every verified relief mission across India and direct cash or physical kits with 80G receipts.
              </p>
              <button
                type="button"
                onClick={() => navigate('/campaigns')}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-bold text-[#141210] transition-transform hover:-translate-y-0.5"
              >
                Explore All Campaigns
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
