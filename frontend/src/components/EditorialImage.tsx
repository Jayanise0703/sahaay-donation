import { PackageCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const CAMPAIGN_IMAGES = {
  heroSunsetRun: '/assets/aistudio/image_0234eae1.png',
  heroCommunity: '/assets/aistudio/images__2__afd4e330.jpg',
  flood: '/assets/aistudio/image_a6ebf437.png',
  wayanad: '/assets/aistudio/image_720a0f12.png',
  manipur: '/assets/aistudio/image_8956d452.png',
  bihar: '/assets/aistudio/image_b9d26056.png',
  odisha: '/assets/aistudio/image_0658dfff.png',
  classroom: '/assets/aistudio/image_bb0c0147.png',
  depot: '/assets/aistudio/image_b711ea1e.png',
  winter: '/assets/aistudio/image_677f3dce.png',
  kit: '/src/assets/images/kit_relief_macro_1797179766472.jpg',
  condAssam: '/src/assets/images/condition_assam_flood_live_1797180600488.jpg',
  condWayanad: '/src/assets/images/condition_wayanad_camp_live_1797180601679.jpg',
  condUttarakhand: '/src/assets/images/condition_uttarakhand_winter_live_1797180603180.jpg',
  condManipur: '/src/assets/images/condition_manipur_camp_live_1797180601746.jpg',
} as const;

const CAMPAIGN_IMAGE_BY_ID: Record<number, string> = {
  1: CAMPAIGN_IMAGES.flood,
  2: CAMPAIGN_IMAGES.wayanad,
  3: CAMPAIGN_IMAGES.manipur,
  4: CAMPAIGN_IMAGES.bihar,
  5: CAMPAIGN_IMAGES.odisha,
  6: CAMPAIGN_IMAGES.classroom,
  7: CAMPAIGN_IMAGES.depot,
  8: CAMPAIGN_IMAGES.winter,
};

const UNIQUE_CAMPAIGN_POOL = [
  CAMPAIGN_IMAGES.flood,
  CAMPAIGN_IMAGES.wayanad,
  CAMPAIGN_IMAGES.manipur,
  CAMPAIGN_IMAGES.bihar,
  CAMPAIGN_IMAGES.odisha,
  CAMPAIGN_IMAGES.classroom,
  CAMPAIGN_IMAGES.depot,
  CAMPAIGN_IMAGES.winter,
];

export function getCampaignImage(campaignId: number, name: string, index: number): string {
  if (CAMPAIGN_IMAGE_BY_ID[campaignId]) {
    return CAMPAIGN_IMAGE_BY_ID[campaignId];
  }
  const lower = name.toLowerCase();
  if (lower.includes('wayanad') || lower.includes('landslide')) return CAMPAIGN_IMAGES.wayanad;
  if (lower.includes('manipur') || lower.includes('conflict')) return CAMPAIGN_IMAGES.manipur;
  if (lower.includes('bihar') || lower.includes('nutrition')) return CAMPAIGN_IMAGES.bihar;
  if (lower.includes('odisha') || lower.includes('meal')) return CAMPAIGN_IMAGES.odisha;
  if (lower.includes('classroom') || lower.includes('school')) return CAMPAIGN_IMAGES.classroom;
  if (lower.includes('chennai') || lower.includes('depot') || lower.includes('preparedness')) return CAMPAIGN_IMAGES.depot;
  if (lower.includes('winter') || lower.includes('earthquake') || lower.includes('uttarakhand')) return CAMPAIGN_IMAGES.winter;
  if (lower.includes('flood') || lower.includes('assam')) return CAMPAIGN_IMAGES.flood;
  return UNIQUE_CAMPAIGN_POOL[index % UNIQUE_CAMPAIGN_POOL.length];
}

export interface SiteConditionFeed {
  regionLabel: string;
  conditionHeadline: string;
  weatherMetric: string;
  accessStatus: string;
  activeTeams: string;
  updatedMinsAgo: number;
  snapshots: Array<{
    url: string;
    tag: string;
    caption: string;
  }>;
}

export function getSiteConditionFeed(location: string, kind: 'need' | 'warehouse'): SiteConditionFeed {
  const lower = location.toLowerCase();

  if (lower.includes('nagaon') || lower.includes('barpeta') || lower.includes('cachar') || lower.includes('assam') || lower.includes('guwahati')) {
    return {
      regionLabel: 'Brahmaputra Basin · Assam',
      conditionHeadline:
        kind === 'warehouse'
          ? 'Guwahati hub dispatch bays loading flat-bottom boats'
          : 'River +1.8m above alert mark · Boat ration shuttles active',
      weatherMetric: '27°C · Monsoon overcast',
      accessStatus: kind === 'warehouse' ? 'Highway & barge open' : 'Boat shuttle only',
      activeTeams: '14 response crews',
      updatedMinsAgo: 6,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.condAssam,
          tag: 'Live Field Cam',
          caption: 'Volunteers transferring purified water jerrycans onto relief rafts near Nagaon sector.',
        },
        {
          url: CAMPAIGN_IMAGES.flood,
          tag: 'Relief Distribution',
          caption: 'Elevated community relief camp distributing dry ration & hydration kits.',
        },
      ],
    };
  }

  if (lower.includes('wayanad') || lower.includes('meppadi') || lower.includes('chooralmala') || lower.includes('mundakkai') || lower.includes('kochi')) {
    return {
      regionLabel: 'Western Ghats · Kerala',
      conditionHeadline:
        kind === 'warehouse'
          ? 'Kochi coastal depot staging prefabricated shelter kits'
          : 'Hill road cleared for light trucks · Medical camp operational',
      weatherMetric: '22°C · Light hill mist',
      accessStatus: 'Single-lane convoy pass',
      activeTeams: '9 medical & civil teams',
      updatedMinsAgo: 11,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.condWayanad,
          tag: 'Live Field Cam',
          caption: 'Temporary hillside camp and mobile health triage operating in Meppadi sector.',
        },
        {
          url: CAMPAIGN_IMAGES.wayanad,
          tag: 'Rehabilitation Site',
          caption: 'Permanent elevated brick-and-timber home handover with local engineers.',
        },
      ],
    };
  }

  if (lower.includes('chamoli') || lower.includes('joshimath') || lower.includes('uttarakhand') || lower.includes('delhi')) {
    return {
      regionLabel: 'Garhwal Himalayas · North Sector',
      conditionHeadline:
        kind === 'warehouse'
          ? 'Delhi NCR hub palletizing thermal blankets & solar lanterns'
          : 'Sub-zero night drop · Insulated shelter domes powered',
      weatherMetric: '4°C · Clear alpine wind',
      accessStatus: 'Mountain convoy clear',
      activeTeams: '7 alpine rescue units',
      updatedMinsAgo: 9,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.condUttarakhand,
          tag: 'Live Field Cam',
          caption: 'Solar-lit insulated geodesic relief shelters and stacked winter blanket pallets in Chamoli.',
        },
        {
          url: CAMPAIGN_IMAGES.winter,
          tag: 'Cold-Weather Ops',
          caption: 'Field team distributing high-altitude thermal kits along ridge settlements.',
        },
      ],
    };
  }

  if (lower.includes('imphal') || lower.includes('churachandpur') || lower.includes('manipur')) {
    return {
      regionLabel: 'Imphal Valley · Manipur',
      conditionHeadline: 'Community shelter hall active · Hygiene & blanket replenishment ongoing',
      weatherMetric: '24°C · Mild breeze',
      accessStatus: 'Escorted valley corridor',
      activeTeams: '11 camp coordinators',
      updatedMinsAgo: 14,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.condManipur,
          tag: 'Live Field Cam',
          caption: 'Volunteers sorting clean water canisters, blankets, and hygiene packs at Imphal camp hall.',
        },
        {
          url: CAMPAIGN_IMAGES.manipur,
          tag: 'Sector Briefing',
          caption: 'Field coordinator verifying family supply allocations against manifest.',
        },
      ],
    };
  }

  if (lower.includes('madhubani') || lower.includes('supaul') || lower.includes('bihar')) {
    return {
      regionLabel: 'Kosi-Mithila Belt · Bihar',
      conditionHeadline: 'Anganwadi nutrition outreach & pediatric screening open',
      weatherMetric: '31°C · Humid sun',
      accessStatus: 'All-weather rural road',
      activeTeams: '8 nutrition health workers',
      updatedMinsAgo: 18,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.bihar,
          tag: 'Live Field Cam',
          caption: 'Health workers issuing fortified nutrition packets to mothers and toddlers in Madhubani.',
        },
        {
          url: CAMPAIGN_IMAGES.condManipur,
          tag: 'Supply Sorting',
          caption: 'Community center staging supplementary rations and sanitation packs.',
        },
      ],
    };
  }

  if (lower.includes('koraput') || lower.includes('malkangiri') || lower.includes('odisha') || lower.includes('bhubaneswar')) {
    return {
      regionLabel: 'Eastern Ghats · Odisha',
      conditionHeadline:
        kind === 'warehouse'
          ? 'Bhubaneswar central kitchen dispatching insulated meal containers'
          : 'Tribal school mid-day kitchen service running at full capacity',
      weatherMetric: '29°C · Partly cloudy',
      accessStatus: 'District highway open',
      activeTeams: '12 kitchen & logistics staff',
      updatedMinsAgo: 12,
      snapshots: [
        {
          url: CAMPAIGN_IMAGES.odisha,
          tag: 'Live Field Cam',
          caption: 'Hot rice and lentil meals served fresh across remote tribal primary schools.',
        },
        {
          url: CAMPAIGN_IMAGES.depot,
          tag: 'Central Hub',
          caption: 'Bulk grain reserves weighed and sealed before regional dispatch.',
        },
      ],
    };
  }

  return {
    regionLabel: 'South Corridor · Logistics Network',
    conditionHeadline:
      kind === 'warehouse'
        ? 'Regional warehouse loading emergency kits & dry rations'
        : 'Pre-monsoon ward readiness drill & water purification active',
    weatherMetric: '30°C · Coastal breeze',
    accessStatus: 'Express corridor open',
    activeTeams: '10 dispatch specialists',
    updatedMinsAgo: 8,
    snapshots: [
      {
        url: CAMPAIGN_IMAGES.depot,
        tag: 'Live Hub Cam',
        caption: 'Regional logistics depot staging waterproof tarpaulins, water tabs, and medical kits.',
      },
      {
        url: CAMPAIGN_IMAGES.condAssam,
        tag: 'Rapid Response',
        caption: 'Standby flood-response boats and portable water treatment units inspected for deployment.',
      },
    ],
  };
}

export function EditorialImage({ src, alt, className = '', fallbackTitle }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-6 text-center ${className}`}
        style={{
          background: 'linear-gradient(135deg, var(--raised) 0%, var(--ground) 100%)',
          color: 'var(--muted)',
        }}
        role="img"
        aria-label={alt}
      >
        <PackageCheck className="h-6 w-6" style={{ color: 'var(--accent)' }} />
        {fallbackTitle && <span className="text-xs font-semibold">{fallbackTitle}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
