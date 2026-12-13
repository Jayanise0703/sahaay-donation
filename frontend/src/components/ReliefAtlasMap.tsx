import {
  ArrowRight,
  Camera,
  CloudSun,
  Compass,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RefreshCw,
  RotateCcw,
  Users,
  Warehouse,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatNumber } from '../api/client';
import type { AtlasData, AtlasNeedNode, AtlasWarehouseNode, UrgencyLevel, User } from '../types/donum';
import { EditorialImage, getSiteConditionFeed } from './EditorialImage';
import { StatusLabel } from './StatusLabel';

interface ReliefAtlasMapProps {
  atlas: AtlasData | null;
  compact?: boolean;
  user?: User | null;
  urgencyFilter?: UrgencyLevel | 'All';
  onActionForNeed?: (need: AtlasNeedNode) => void;
  onOpenFullAtlas?: () => void;
}

const MIN_LAT = 6.8;
const MAX_LAT = 37.0;
const MIN_LNG = 67.6;
const MAX_LNG = 97.8;
const SVG_W = 640;
const SVG_H = 680;
const PAD = 32;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = PAD + ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (SVG_W - PAD * 2);
  const y = PAD + ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (SVG_H - PAD * 2);
  return { x, y };
}

// High-resolution India mainland coastline & border polyline (degrees lat, lng)
const INDIA_OUTLINE: Array<[number, number]> = [
  [37.0, 74.6],
  [36.6, 75.9],
  [35.8, 77.6],
  [34.7, 78.6],
  [33.8, 79.1],
  [32.6, 78.7],
  [31.9, 78.9],
  [31.2, 79.1],
  [30.5, 80.1],
  [29.8, 80.4],
  [28.8, 80.1],
  [28.0, 81.2],
  [27.5, 82.8],
  [27.4, 84.3],
  [26.6, 85.4],
  [26.5, 87.2],
  [26.7, 88.1],
  [27.8, 88.2],
  [28.0, 88.9],
  [27.2, 88.9],
  [26.8, 89.8],
  [26.8, 91.5],
  [27.2, 92.2],
  [27.9, 93.6],
  [29.1, 95.2],
  [28.5, 96.8],
  [27.8, 97.4],
  [27.1, 96.4],
  [26.6, 95.3],
  [25.6, 94.9],
  [24.5, 94.5],
  [23.2, 93.4],
  [22.1, 92.9],
  [23.4, 92.3],
  [24.4, 92.3],
  [25.1, 92.0],
  [25.2, 90.2],
  [25.8, 89.8],
  [26.2, 88.9],
  [25.2, 88.7],
  [24.1, 88.8],
  [22.6, 89.0],
  [21.6, 88.1],
  [21.5, 87.1],
  [20.7, 86.9],
  [19.7, 85.6],
  [18.8, 84.5],
  [17.7, 83.3],
  [16.6, 82.3],
  [15.8, 80.9],
  [14.4, 80.2],
  [13.1, 80.3],
  [11.7, 79.8],
  [10.3, 79.8],
  [9.2, 79.3],
  [8.7, 78.2],
  [8.1, 77.5],
  [8.8, 76.6],
  [9.9, 76.2],
  [11.3, 75.8],
  [12.8, 74.8],
  [14.5, 74.3],
  [15.6, 73.8],
  [17.3, 73.2],
  [19.1, 72.8],
  [20.5, 72.8],
  [21.6, 72.5],
  [21.1, 71.7],
  [20.7, 70.7],
  [21.7, 69.6],
  [22.5, 69.0],
  [22.9, 70.1],
  [23.3, 68.7],
  [24.0, 68.4],
  [24.6, 69.5],
  [25.2, 70.7],
  [26.7, 69.5],
  [27.9, 70.3],
  [29.1, 72.3],
  [30.5, 73.8],
  [31.8, 74.5],
  [32.8, 74.4],
  [34.1, 73.7],
  [35.2, 74.1],
  [36.4, 73.4],
  [37.0, 74.6],
];

// Subtle Sri Lanka neighboring landmass for maritime context
const SRI_LANKA_OUTLINE: Array<[number, number]> = [
  [9.8, 80.1],
  [9.0, 81.0],
  [7.7, 81.8],
  [6.0, 80.8],
  [6.3, 79.9],
  [7.9, 79.7],
  [9.5, 79.9],
];

// Andaman & Nicobar Islands subtle markers
const ISLAND_CLUSTERS: Array<{ label: string; coords: Array<[number, number]> }> = [
  {
    label: 'Andaman & Nicobar',
    coords: [
      [13.2, 92.9],
      [12.1, 92.7],
      [10.7, 92.5],
      [8.1, 93.5],
      [7.0, 93.8],
    ],
  },
  {
    label: 'Lakshadweep',
    coords: [
      [11.2, 72.7],
      [10.5, 72.6],
      [9.9, 72.9],
    ],
  },
];

// Internal regional / state division arcs for geographic orientation
const REGIONAL_BORDERS: Array<Array<[number, number]>> = [
  // J&K / Himachal / Uttarakhand
  [[32.8, 74.5], [32.3, 76.2], [32.5, 78.6]],
  [[31.1, 76.6], [30.4, 77.6], [29.8, 80.2]],
  // Rajasthan / Gujarat / MP
  [[29.8, 73.8], [27.5, 75.2], [26.8, 77.7], [24.2, 76.6], [23.8, 74.2], [24.6, 71.2]],
  [[24.0, 72.5], [22.4, 73.9], [21.5, 72.6]],
  // UP / Bihar / Bengal / Odisha
  [[29.9, 77.5], [27.6, 78.2], [26.4, 80.3], [25.4, 83.2], [24.4, 84.3], [24.7, 87.8]],
  [[27.2, 84.1], [26.3, 84.4], [25.2, 83.8], [24.3, 84.0], [24.2, 86.9]],
  [[24.2, 86.9], [22.4, 86.6], [21.7, 87.3]],
  [[22.4, 86.6], [21.8, 84.1], [20.4, 82.6], [18.9, 82.2], [18.1, 84.0]],
  // Maharashtra / Telangana / Karnataka / AP / TN / Kerala
  [[21.5, 72.9], [21.6, 76.2], [21.2, 79.8], [19.4, 80.4], [18.2, 81.9]],
  [[19.8, 73.0], [18.5, 75.9], [17.4, 77.5], [16.3, 74.5], [15.6, 73.8]],
  [[18.8, 77.5], [17.3, 78.6], [16.2, 80.3], [14.5, 80.1]],
  [[16.2, 74.5], [15.4, 76.5], [13.9, 78.2], [12.5, 77.6], [11.6, 76.3], [12.8, 74.9]],
  [[13.1, 80.2], [12.6, 78.6], [11.4, 77.1], [9.6, 77.2], [8.2, 77.5]],
  // North-East Assam / Manipur / Meghalaya divider
  [[26.8, 90.0], [26.1, 91.2], [26.0, 93.4], [25.2, 94.5]],
  [[25.8, 92.6], [24.6, 92.6], [24.4, 93.8]],
];

// Major relief river basins
const RIVERS: Array<{ name: string; points: Array<[number, number]> }> = [
  {
    name: 'Brahmaputra',
    points: [
      [28.2, 95.3],
      [27.4, 94.6],
      [26.7, 93.5],
      [26.2, 91.7],
      [26.1, 90.0],
    ],
  },
  {
    name: 'Ganga',
    points: [
      [30.1, 78.3],
      [28.2, 78.4],
      [26.4, 80.4],
      [25.4, 82.9],
      [25.6, 85.2],
      [24.9, 87.9],
    ],
  },
  {
    name: 'Godavari',
    points: [
      [19.9, 73.8],
      [19.1, 76.9],
      [18.7, 79.5],
      [17.0, 81.8],
    ],
  },
  {
    name: 'Krishna',
    points: [
      [17.9, 73.7],
      [16.8, 75.8],
      [16.2, 78.5],
      [16.4, 80.6],
    ],
  },
];

function toPath(coords: Array<[number, number]>, close = false): string {
  const segs = coords.map(([lat, lng], idx) => {
    const { x, y } = project(lat, lng);
    return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return close ? `${segs.join(' ')} Z` : segs.join(' ');
}

const OUTLINE_PATH = toPath(INDIA_OUTLINE, true);
const SRI_LANKA_PATH = toPath(SRI_LANKA_OUTLINE, true);

interface RegionPreset {
  id: string;
  label: string;
  viewBox: [number, number, number, number];
}

const REGION_PRESETS: RegionPreset[] = [
  { id: 'all', label: 'All India', viewBox: [0, 0, SVG_W, SVG_H] },
  { id: 'ne', label: 'North-East', viewBox: [390, 155, 235, 250] },
  { id: 'north', label: 'Himalayan North', viewBox: [130, 55, 270, 260] },
  { id: 'south', label: 'South & Kerala', viewBox: [120, 390, 290, 270] },
];

export function ReliefAtlasMap({
  atlas,
  compact = false,
  user,
  urgencyFilter = 'All',
  onActionForNeed,
  onOpenFullAtlas,
}: ReliefAtlasMapProps) {
  const filteredNeeds = useMemo(() => {
    if (!atlas) return [];
    if (urgencyFilter === 'All') return atlas.needs;
    return atlas.needs.filter((n) => n.urgency === urgencyFilter);
  }, [atlas, urgencyFilter]);

  const [selectedNeedId, setSelectedNeedId] = useState<number | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [layerMode, setLayerMode] = useState<'all' | 'camps' | 'depots'>('all');
  const [regionId, setRegionId] = useState<string>('all');
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [snapshotIdx, setSnapshotIdx] = useState<number>(0);
  const [liveCheckCount, setLiveCheckCount] = useState<number>(0);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>('Live feed active');

  const activeNeed: AtlasNeedNode | null = useMemo(() => {
    if (filteredNeeds.length === 0) return null;
    return filteredNeeds.find((n) => n.requirementId === selectedNeedId) ?? filteredNeeds[0];
  }, [filteredNeeds, selectedNeedId]);

  const activeWarehouse: AtlasWarehouseNode | null = useMemo(() => {
    if (!atlas) return null;
    if (selectedWarehouseId) {
      return atlas.warehouses.find((w) => w.warehouseId === selectedWarehouseId) ?? null;
    }
    return null;
  }, [atlas, selectedWarehouseId]);

  // Reset snapshot index when switching locations
  useEffect(() => {
    setSnapshotIdx(0);
  }, [activeNeed?.requirementId, activeWarehouse?.warehouseId]);

  const currentViewBox = useMemo(() => {
    const preset = REGION_PRESETS.find((r) => r.id === regionId) ?? REGION_PRESETS[0];
    const [vx, vy, vw, vh] = preset.viewBox;
    const nw = vw / zoomScale;
    const nh = vh / zoomScale;
    const nx = Math.max(0, Math.min(SVG_W - nw, vx + (vw - nw) / 2));
    const ny = Math.max(0, Math.min(SVG_H - nh, vy + (vh - nh) / 2));
    return `${nx.toFixed(1)} ${ny.toFixed(1)} ${nw.toFixed(1)} ${nh.toFixed(1)}`;
  }, [regionId, zoomScale]);

  const arcData = useMemo(() => {
    if (!atlas || !activeNeed?.bestDepot) return null;
    const depot = atlas.warehouses.find((w) => w.warehouseId === activeNeed.bestDepot!.warehouseId);
    if (!depot) return null;
    const from = project(depot.lat, depot.lng);
    const to = project(activeNeed.lat, activeNeed.lng);
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2 - Math.max(24, Math.hypot(to.x - from.x, to.y - from.y) * 0.22);
    return {
      path: `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`,
      from,
      to,
      depot,
    };
  }, [activeNeed, atlas]);

  const activeConditionFeed = useMemo(() => {
    if (activeWarehouse) {
      return getSiteConditionFeed(`${activeWarehouse.name} ${activeWarehouse.location}`, 'warehouse');
    }
    if (activeNeed) {
      return getSiteConditionFeed(activeNeed.location, 'need');
    }
    return null;
  }, [activeWarehouse, activeNeed]);

  if (!atlas) {
    return (
      <div className="sahaay-panel flex h-full min-h-[420px] items-center justify-center p-6 text-sm" style={{ color: 'var(--muted)' }}>
        Loading dispatch network...
      </div>
    );
  }

  const urgencyColor = (u: UrgencyLevel) => {
    if (u === 'Critical') return 'var(--accent)';
    if (u === 'High') return 'var(--warn)';
    if (u === 'Medium') return 'var(--text)';
    return 'var(--sky)';
  };

  const handleRefreshLiveFeed = () => {
    setLiveCheckCount((c) => c + 1);
    setSnapshotIdx((idx) => (idx + 1) % 2);
    const now = new Date();
    setLastSyncedLabel(
      `Synced ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
    );
  };

  const currentSnapshot =
    activeConditionFeed?.snapshots[snapshotIdx % activeConditionFeed.snapshots.length] ?? null;

  return (
    <div className="sahaay-elevated overflow-hidden">
      {/* Header Control Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
        style={{ borderColor: 'var(--rule)' }}
      >
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
            India Relief &amp; Live Condition Atlas
          </h3>
          <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
            Click any camp or regional depot pin to inspect live ground photos and convoy telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layer selector */}
          <div
            className="inline-flex rounded border p-0.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--ground)' }}
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'camps', label: 'Camps' },
                { id: 'depots', label: 'Depots' },
              ] as const
            ).map((layer) => {
              const active = layerMode === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setLayerMode(layer.id)}
                  className="rounded px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: active ? 'var(--surface)' : 'transparent',
                    color: active ? 'var(--text)' : 'var(--muted)',
                  }}
                >
                  {layer.label}
                </button>
              );
            })}
          </div>

          {onOpenFullAtlas && (
            <button
              type="button"
              onClick={onOpenFullAtlas}
              className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
              style={{ color: 'var(--accent-ink)' }}
            >
              Full corridor view
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className={compact ? 'grid md:grid-cols-12' : 'grid lg:grid-cols-12'}>
        {/* Realistic Cartographic Map Canvas */}
        <div
          className={`${compact ? 'md:col-span-7' : 'lg:col-span-7'} relative flex flex-col justify-between border-b lg:border-b-0 lg:border-r`}
          style={{
            borderColor: 'var(--rule)',
            background:
              'radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--sky) 6%, var(--ground)) 0%, var(--ground) 100%)',
          }}
        >
          {/* Floating Region Focus & Zoom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2" style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--surface)' }}>
            <div className="flex flex-wrap items-center gap-1">
              <Compass className="mr-1 h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              {REGION_PRESETS.map((r) => {
                const active = regionId === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRegionId(r.id);
                      setZoomScale(1);
                    }}
                    className="rounded px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? '#FFFFFF' : 'var(--muted)',
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoomScale((z) => Math.max(1, Number((z - 0.3).toFixed(2))))}
                className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoomScale((z) => Math.min(2.2, Number((z + 0.3).toFixed(2))))}
                className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset map view"
                onClick={() => {
                  setRegionId('all');
                  setZoomScale(1);
                }}
                className="inline-flex h-7 w-7 items-center justify-center rounded border transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 overflow-hidden">
            <svg
              viewBox={currentViewBox}
              className="h-full max-h-[580px] w-full select-none transition-all duration-300"
              role="img"
              aria-label="Interactive topographic relief logistics map of India showing states, river basins, depots, and live field camps"
            >
              <defs>
                <linearGradient id="indiaLandGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="var(--surface)" />
                  <stop offset="100%" stopColor="var(--raised)" />
                </linearGradient>
                <filter id="landShadow" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000000" floodOpacity="0.08" />
                </filter>
              </defs>

              {/* Coordinate Graticule */}
              {[10, 15, 20, 25, 30, 35].map((lat) => {
                const { y } = project(lat, MIN_LNG);
                return (
                  <g key={`lat-${lat}`}>
                    <line
                      x1={PAD}
                      x2={SVG_W - PAD}
                      y1={y}
                      y2={y}
                      stroke="var(--border)"
                      strokeWidth="0.8"
                      strokeDasharray="2 5"
                      opacity="0.7"
                    />
                    <text x={6} y={y + 3} fontSize="8.5" fill="var(--muted)" fontFamily="IBM Plex Mono, monospace">
                      {lat}°N
                    </text>
                  </g>
                );
              })}
              {[70, 75, 80, 85, 90, 95].map((lng) => {
                const { x } = project(MIN_LAT, lng);
                return (
                  <g key={`lng-${lng}`}>
                    <line
                      x1={x}
                      x2={x}
                      y1={PAD}
                      y2={SVG_H - PAD}
                      stroke="var(--border)"
                      strokeWidth="0.8"
                      strokeDasharray="2 5"
                      opacity="0.7"
                    />
                    <text x={x - 10} y={SVG_H - 8} fontSize="8.5" fill="var(--muted)" fontFamily="IBM Plex Mono, monospace">
                      {lng}°E
                    </text>
                  </g>
                );
              })}

              {/* Maritime Labels */}
              <text
                x={project(14.5, 70.5).x}
                y={project(14.5, 70.5).y}
                fontSize="10"
                fontStyle="italic"
                fill="var(--muted)"
                opacity="0.65"
                letterSpacing="2"
              >
                ARABIAN SEA
              </text>
              <text
                x={project(14.2, 85.2).x}
                y={project(14.2, 85.2).y}
                fontSize="10"
                fontStyle="italic"
                fill="var(--muted)"
                opacity="0.65"
                letterSpacing="2"
              >
                BAY OF BENGAL
              </text>

              {/* Subtle Sri Lanka contour */}
              <path
                d={SRI_LANKA_PATH}
                fill="var(--raised)"
                stroke="var(--border)"
                strokeWidth="1"
                opacity="0.55"
              />

              {/* Coastal Shelf Halo */}
              <path
                d={OUTLINE_PATH}
                fill="none"
                stroke="var(--sky)"
                strokeWidth="7"
                strokeLinejoin="round"
                opacity="0.08"
              />

              {/* India Topographic Silhouette */}
              <path
                d={OUTLINE_PATH}
                fill="url(#indiaLandGrad)"
                stroke="var(--control)"
                strokeWidth="1.4"
                strokeLinejoin="round"
                filter="url(#landShadow)"
              />

              {/* Internal State & Regional Dividers */}
              {REGIONAL_BORDERS.map((seg, i) => (
                <path
                  key={`border-${i}`}
                  d={toPath(seg)}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="0.9"
                  strokeDasharray="3 2"
                  opacity="0.85"
                />
              ))}

              {/* Major River Basins */}
              {RIVERS.map((riv) => (
                <path
                  key={riv.name}
                  d={toPath(riv.points)}
                  fill="none"
                  stroke="var(--sky)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.32"
                />
              ))}

              {/* Island Territories */}
              {ISLAND_CLUSTERS.map((cluster) =>
                cluster.coords.map(([lat, lng], idx) => {
                  const pt = project(lat, lng);
                  return (
                    <circle
                      key={`${cluster.label}-${idx}`}
                      cx={pt.x}
                      cy={pt.y}
                      r="2.2"
                      fill="var(--surface)"
                      stroke="var(--control)"
                      strokeWidth="1"
                    />
                  );
                })
              )}

              {/* Context Supply Lines */}
              {layerMode === 'all' &&
                filteredNeeds.slice(0, 12).map((n) => {
                  if (!n.bestDepot || n.requirementId === activeNeed?.requirementId) return null;
                  const depot = atlas.warehouses.find((w) => w.warehouseId === n.bestDepot!.warehouseId);
                  if (!depot) return null;
                  const from = project(depot.lat, depot.lng);
                  const to = project(n.lat, n.lng);
                  return (
                    <line
                      key={`ctx-${n.requirementId}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke="var(--border)"
                      strokeWidth="1"
                      opacity="0.7"
                    />
                  );
                })}

              {/* Active Optimal Supply Corridor + Animated Convoy Beacon */}
              {arcData && !activeWarehouse && (
                <g>
                  <path
                    id="active-corridor-arc"
                    d={arcData.path}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.4"
                    strokeDasharray="5 4"
                  />
                  <circle cx={arcData.from.x} cy={arcData.from.y} r="11" fill="var(--accent)" opacity="0.16" />
                  <circle cx={arcData.to.x} cy={arcData.to.y} r="15" fill="var(--accent)" opacity="0.14" />
                  <circle r="3.6" fill="var(--accent)" stroke="var(--surface)" strokeWidth="1.5">
                    <animateMotion dur="3.4s" repeatCount="indefinite" path={arcData.path} />
                  </circle>
                </g>
              )}

              {/* Field Emergency / Camp Nodes */}
              {layerMode !== 'depots' &&
                filteredNeeds.map((n, index) => {
                  const { x, y } = project(n.lat, n.lng);
                  const angle = (index % 6) * (Math.PI / 3);
                  const offsetR = (index % 3) * 4.5;
                  const nx = x + Math.cos(angle) * offsetR;
                  const ny = y + Math.sin(angle) * offsetR;
                  const isSelected = activeNeed?.requirementId === n.requirementId && !activeWarehouse;

                  return (
                    <g
                      key={`need-${n.requirementId}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredLabel(`${n.location} · ${n.itemName} (${n.urgency})`)}
                      onMouseLeave={() => setHoveredLabel(null)}
                      onClick={() => {
                        setSelectedWarehouseId(null);
                        setSelectedNeedId(n.requirementId);
                      }}
                    >
                      {n.urgency === 'Critical' && (
                        <circle
                          cx={nx}
                          cy={ny}
                          r="12"
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.2"
                          opacity="0.55"
                        >
                          <animate attributeName="r" from="6" to="16" dur="2.2s" repeatCount="indefinite" />
                          <animate attributeName="opacity" from="0.7" to="0" dur="2.2s" repeatCount="indefinite" />
                        </circle>
                      )}
                      <circle
                        cx={nx}
                        cy={ny}
                        r={isSelected ? 7.5 : 5}
                        fill={urgencyColor(n.urgency)}
                        stroke="var(--surface)"
                        strokeWidth="2"
                      />
                      {isSelected && (
                        <>
                          <circle
                            cx={nx}
                            cy={ny}
                            r="12.5"
                            fill="none"
                            stroke={urgencyColor(n.urgency)}
                            strokeWidth="1.6"
                          />
                          <text
                            x={nx + 11}
                            y={ny - 6}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="var(--text)"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {n.location.split(',')[0]}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}

              {/* Regional Warehouse Depot Hubs */}
              {layerMode !== 'camps' &&
                atlas.warehouses.map((w) => {
                  const { x, y } = project(w.lat, w.lng);
                  const isSelected =
                    activeWarehouse?.warehouseId === w.warehouseId ||
                    (!activeWarehouse && activeNeed?.bestDepot?.warehouseId === w.warehouseId);

                  return (
                    <g
                      key={`wh-${w.warehouseId}`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredLabel(`${w.name} · ${formatNumber(w.totalUnits)} units ready`)}
                      onMouseLeave={() => setHoveredLabel(null)}
                      onClick={() => setSelectedWarehouseId(w.warehouseId)}
                    >
                      <rect
                        x={x - 6}
                        y={y - 6}
                        width="12"
                        height="12"
                        rx="2"
                        fill={isSelected ? 'var(--accent)' : 'var(--text)'}
                        stroke="var(--surface)"
                        strokeWidth="2"
                      />
                      <text
                        x={x + 10}
                        y={y + 3.5}
                        fontSize="10"
                        fontWeight={isSelected ? '700' : '600'}
                        fill="var(--text)"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {w.name.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
            </svg>

            {/* Live Map Hover / Coordinate Readout */}
            {hoveredLabel && (
              <div
                className="pointer-events-none absolute bottom-3 left-3 rounded border px-3 py-1.5 text-xs font-semibold shadow-sm"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
              >
                {hoveredLabel}
              </div>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 text-[11px]"
            style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--surface)', color: 'var(--muted)' }}
          >
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: 'var(--text)' }} />
                Depot Hub ({atlas.warehouses.length})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                Critical Site
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--warn)' }} />
                High Need
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4" style={{ backgroundColor: 'var(--accent)' }} />
                Live Convoy Arc
              </span>
            </div>
            <span className="font-mono text-[10px] tabular-nums">
              {filteredNeeds.length} active pins
            </span>
          </div>
        </div>

        {/* Right Live Field Conditions & Dispatch Inspector */}
        <div className={`${compact ? 'md:col-span-5' : 'lg:col-span-5'} flex flex-col justify-between p-5`}>
          <div>
            {/* Live Site Condition Photo Feed Card */}
            {activeConditionFeed && currentSnapshot && (
              <div className="mb-5 overflow-hidden rounded border" style={{ borderColor: 'var(--border)' }}>
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <EditorialImage
                    key={currentSnapshot.url}
                    src={currentSnapshot.url}
                    alt={`${activeWarehouse ? activeWarehouse.name : activeNeed?.location} live ground condition`}
                    fallbackTitle={activeConditionFeed.regionLabel}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                  />

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                    <span className="rounded bg-black/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-sm">
                      {currentSnapshot.tag} · {liveCheckCount > 0 ? lastSyncedLabel : `${activeConditionFeed.updatedMinsAgo}m ago`}
                    </span>

                    <button
                      type="button"
                      onClick={handleRefreshLiveFeed}
                      className="inline-flex items-center gap-1 rounded bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/90"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Refresh feed
                    </button>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-[11px] font-medium text-white/80">
                      {activeConditionFeed.regionLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-bold leading-snug">
                      {activeConditionFeed.conditionHeadline}
                    </div>
                  </div>
                </div>

                {/* Live Snapshot Caption & Camera Angle Switcher */}
                <div className="border-t p-3" style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--surface)' }}>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {currentSnapshot.caption}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {activeConditionFeed.snapshots.map((snap, idx) => (
                        <button
                          key={snap.tag}
                          type="button"
                          onClick={() => setSnapshotIdx(idx)}
                          className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition-colors"
                          style={{
                            borderColor: snapshotIdx % activeConditionFeed.snapshots.length === idx ? 'var(--accent)' : 'var(--border)',
                            backgroundColor:
                              snapshotIdx % activeConditionFeed.snapshots.length === idx ? 'var(--accent-soft)' : 'var(--ground)',
                            color: snapshotIdx % activeConditionFeed.snapshots.length === idx ? 'var(--accent-ink)' : 'var(--muted)',
                          }}
                        >
                          <Camera className="h-3 w-3" />
                          {snap.tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Weather / Access / Team Telemetry */}
                  <div className="mt-3 grid grid-cols-3 gap-2 border-t pt-2.5 text-[11px]" style={{ borderColor: 'var(--rule)' }}>
                    <div>
                      <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
                        <CloudSun className="h-3 w-3" />
                        Conditions
                      </div>
                      <div className="mt-0.5 truncate font-semibold" style={{ color: 'var(--text)' }}>
                        {activeConditionFeed.weatherMetric}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
                        <Navigation className="h-3 w-3" />
                        Access
                      </div>
                      <div className="mt-0.5 truncate font-semibold" style={{ color: 'var(--text)' }}>
                        {activeConditionFeed.accessStatus}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--muted)' }}>
                        <Users className="h-3 w-3" />
                        On ground
                      </div>
                      <div className="mt-0.5 truncate font-semibold" style={{ color: 'var(--text)' }}>
                        {activeConditionFeed.activeTeams}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selected Node Operational Details */}
            {activeWarehouse ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--accent-ink)' }}>
                    <Warehouse className="h-3.5 w-3.5" />
                    Regional Depot
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedWarehouseId(null)}
                    className="text-xs font-semibold hover:underline"
                    style={{ color: 'var(--accent-ink)' }}
                  >
                    Inspect active camp route
                  </button>
                </div>
                <h4 className="mt-1.5 text-lg font-bold" style={{ color: 'var(--text)' }}>
                  {activeWarehouse.name}
                </h4>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {activeWarehouse.location}
                </p>

                <div className="sahaay-well mt-3 grid grid-cols-2 gap-3 p-3.5">
                  <div>
                    <div className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                      Ready Stock
                    </div>
                    <div className="mt-0.5 text-lg font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                      {formatNumber(activeWarehouse.totalUnits)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
                      Low Alerts
                    </div>
                    <div
                      className="mt-0.5 text-lg font-bold tabular-nums"
                      style={{ color: activeWarehouse.lowStockCount > 0 ? 'var(--danger)' : 'var(--ok)' }}
                    >
                      {activeWarehouse.lowStockCount}
                    </div>
                  </div>
                </div>

                <div className="mt-3.5">
                  <div className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Largest Stock Reserves
                  </div>
                  <ul className="mt-1.5 divide-y text-xs" style={{ borderColor: 'var(--rule)' }}>
                    {activeWarehouse.topItems.map((item) => (
                      <li key={item.itemName} className="flex justify-between py-1.5">
                        <span className="font-medium" style={{ color: 'var(--text)' }}>
                          {item.itemName}
                        </span>
                        <span className="font-mono font-semibold tabular-nums" style={{ color: 'var(--muted)' }}>
                          {formatNumber(item.quantity)} {item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : activeNeed ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    <MapPin className="h-3.5 w-3.5" style={{ color: urgencyColor(activeNeed.urgency) }} />
                    {activeNeed.location}
                  </span>
                  <StatusLabel value={activeNeed.urgency} />
                </div>

                <h4 className="mt-1.5 text-lg font-bold" style={{ color: 'var(--text)' }}>
                  {activeNeed.itemName}
                </h4>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                  {activeNeed.campaignName} · {formatNumber(activeNeed.remaining)} units still needed
                </p>

                <div className="mt-3">
                  <div className="flex justify-between text-[11px] font-medium tabular-nums" style={{ color: 'var(--muted)' }}>
                    <span>Camp fulfillment</span>
                    <span className="font-mono font-bold" style={{ color: 'var(--text)' }}>
                      {activeNeed.fulfillmentPercent}%
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, idx) => {
                      const filled = activeNeed.fulfillmentPercent >= (idx + 1) * 10;
                      return (
                        <div
                          key={idx}
                          className="h-2"
                          style={{
                            backgroundColor: filled ? 'var(--accent)' : 'var(--raised)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {activeNeed.bestDepot ? (
                  <div className="sahaay-well mt-3.5 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent-ink)' }}>
                      <Navigation className="h-3.5 w-3.5" />
                      Optimal Supply Corridor
                    </div>
                    <div className="mt-1.5 text-sm font-bold" style={{ color: 'var(--text)' }}>
                      {activeNeed.bestDepot.warehouseName} → {activeNeed.location}
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                      <div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                          Distance
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--text)' }}>
                          {formatNumber(activeNeed.bestDepot.distanceKm)} km
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                          Convoy ETA
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--text)' }}>
                          {activeNeed.bestDepot.etaHours}h
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px]" style={{ color: 'var(--muted)' }}>
                          Coverage
                        </div>
                        <div className="font-semibold" style={{ color: 'var(--ok)' }}>
                          {activeNeed.bestDepot.coveragePercent}%
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="sahaay-well mt-3.5 p-3.5 text-xs" style={{ color: 'var(--danger)' }}>
                    No matching stock currently in regional warehouses. Direct donor procurement needed.
                  </div>
                )}

                <div className="mt-3.5">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>
                    Switch field site
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {filteredNeeds.slice(0, compact ? 4 : 6).map((n) => {
                      const isActive = n.requirementId === activeNeed.requirementId;
                      return (
                        <button
                          key={n.requirementId}
                          type="button"
                          onClick={() => {
                            setSelectedWarehouseId(null);
                            setSelectedNeedId(n.requirementId);
                          }}
                          className="rounded border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap"
                          style={{
                            borderColor: isActive ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--surface)',
                            color: isActive ? 'var(--accent-ink)' : 'var(--muted)',
                          }}
                        >
                          {n.location.split(',')[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                No field needs match this filter.
              </p>
            )}
          </div>

          {activeNeed && onActionForNeed && (
            <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--rule)' }}>
              <button
                type="button"
                onClick={() => onActionForNeed(activeNeed)}
                className="sahaay-btn-primary w-full px-4 py-2 text-xs"
              >
                {user && (user.role === 'Volunteer' || user.role === 'Admin')
                  ? 'Dispatch supplies to this site'
                  : 'Support this response'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
