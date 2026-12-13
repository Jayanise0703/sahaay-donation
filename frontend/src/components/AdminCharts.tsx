import { Activity, Layers, Target, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { formatINR, formatNumber } from '../api/client';
import type { DashboardChartsData } from '../types/donum';

interface AdminChartsProps {
  charts: DashboardChartsData;
}

export function AdminCharts({ charts }: AdminChartsProps) {
  const [activeMonthIdx, setActiveMonthIdx] = useState<number | null>(null);
  const [activePulseIdx, setActivePulseIdx] = useState<number | null>(null);

  const trends = charts.trends;
  const maxCash = Math.max(1, ...trends.map((t) => t.cashTotal));
  const avgCash = trends.length > 0 ? Math.round(trends.reduce((s, t) => s + t.cashTotal, 0) / trends.length) : 0;
  const totalSixMonthCash = trends.reduce((s, t) => s + t.cashTotal, 0);
  const avgLinePct = Math.min(92, Math.max(8, Math.round((avgCash / maxCash) * 100)));

  const focusedTrend = activeMonthIdx !== null ? trends[activeMonthIdx] : null;

  // Pulse waveform coordinates for donationCount velocity
  const maxGifts = Math.max(1, ...trends.map((t) => t.donationCount));
  const totalGiftsSixMonths = trends.reduce((s, t) => s + t.donationCount, 0);
  const svgW = 320;
  const svgH = 92;
  const padX = 18;
  const padY = 16;

  const pulsePoints = trends.map((t, idx) => {
    const x =
      trends.length <= 1
        ? svgW / 2
        : padX + (idx / (trends.length - 1)) * (svgW - padX * 2);
    const ratio = t.donationCount / maxGifts;
    const y = svgH - padY - ratio * (svgH - padY * 2);
    return { x, y, ...t };
  });

  const pulsePath =
    pulsePoints.length > 0
      ? pulsePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';

  const pulseAreaPath =
    pulsePoints.length > 0
      ? `${pulsePath} L ${pulsePoints[pulsePoints.length - 1].x.toFixed(1)} ${svgH - 6} L ${pulsePoints[0].x.toFixed(1)} ${svgH - 6} Z`
      : '';

  const cashEntry = charts.donationTypes.find((d) => d.type === 'Cash') ?? { count: 0, total: 0 };
  const kindEntry = charts.donationTypes.find((d) => d.type === 'Kind') ?? { count: 0, total: 0 };
  const totalMixCount = Math.max(1, cashEntry.count + kindEntry.count);
  const cashPct = Math.round((cashEntry.count / totalMixCount) * 100);
  const kindPct = 100 - cashPct;

  const totalNeeds = Math.max(1, charts.urgency.reduce((s, u) => s + u.count, 0));
  const maxUrgency = Math.max(1, ...charts.urgency.map((u) => u.count));
  const urgencyColor: Record<string, string> = {
    Critical: 'var(--accent)',
    High: 'var(--warn)',
    Medium: 'var(--text)',
    Low: 'var(--sky)',
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Instrument 1: Vertical Gradient Capsule Bar Telemetry (Screenshot-inspired) */}
      <div className="sahaay-elevated p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded"
              style={{ backgroundColor: 'var(--raised)', color: 'var(--text)' }}
            >
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                Monthly cash capital
              </h3>
              <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                {focusedTrend
                  ? `${focusedTrend.month} · ${formatNumber(focusedTrend.donationCount)} gifts`
                  : '6-month inflow vs period baseline'}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
            Avg {formatINR(avgCash)}
          </span>
        </div>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
            {focusedTrend ? formatINR(focusedTrend.cashTotal) : formatINR(totalSixMonthCash)}
          </span>
          <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: 'var(--accent-ink)' }}>
            {focusedTrend ? `${focusedTrend.month}` : `${trends.length} months tracked`}
          </span>
        </div>

        {/* Capsule Tracks with dashed average line */}
        <div className="relative mt-6 h-44">
          {/* Dashed Mean Reference Line */}
          <div
            className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed"
            style={{
              bottom: `${Math.max(20, Math.round(avgLinePct * 0.78) + 22)}px`,
              borderColor: 'var(--control)',
            }}
          />

          <div className="grid h-full grid-cols-6 items-end gap-3">
            {trends.map((t, idx) => {
              const heightPct = t.cashTotal > 0 ? Math.max(10, Math.round((t.cashTotal / maxCash) * 100)) : 4;
              const isFocused = activeMonthIdx === idx;
              return (
                <button
                  key={t.month}
                  type="button"
                  onMouseEnter={() => setActiveMonthIdx(idx)}
                  onMouseLeave={() => setActiveMonthIdx(null)}
                  onClick={() => setActiveMonthIdx(isFocused ? null : idx)}
                  className="flex h-full flex-col items-center justify-end gap-2 text-center focus:outline-none"
                >
                  <div
                    className="font-mono text-[10px] font-semibold tabular-nums truncate w-full"
                    style={{ color: isFocused ? 'var(--accent-ink)' : 'var(--muted)' }}
                  >
                    {t.cashTotal > 0 ? formatINR(t.cashTotal).replace('₹', '₹') : '—'}
                  </div>
                  <div
                    className="flex w-full max-w-[38px] flex-1 items-end overflow-hidden rounded-t-sm"
                    style={{ backgroundColor: 'var(--ground)' }}
                  >
                    <div
                      className="w-full rounded-t-sm transition-all duration-200"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          t.cashTotal > 0
                            ? isFocused
                              ? 'var(--accent)'
                              : 'linear-gradient(180deg, var(--accent) 0%, var(--accent-track) 100%)'
                            : 'var(--border)',
                      }}
                    />
                  </div>
                  <div
                    className="font-mono text-[11px] font-semibold whitespace-nowrap"
                    style={{ color: isFocused ? 'var(--text)' : 'var(--muted)' }}
                  >
                    {t.month.split(' ')[0]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Instrument 2: Dispatch Cadence Pulse Waveform & Contribution Split */}
      <div className="sahaay-elevated flex flex-col justify-between p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded"
                style={{ backgroundColor: 'var(--raised)', color: 'var(--accent)' }}
              >
                <Activity className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                  Contribution velocity pulse
                </h3>
                <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                  {activePulseIdx !== null && pulsePoints[activePulseIdx]
                    ? `${pulsePoints[activePulseIdx].month} · ${formatNumber(pulsePoints[activePulseIdx].donationCount)} pledges`
                    : 'Gift cadence across active cycles'}
                </p>
              </div>
            </div>
            <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              {formatNumber(cashEntry.count + kindEntry.count)} lifetime
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-bold tabular-nums" style={{ color: 'var(--text)' }}>
              {activePulseIdx !== null && pulsePoints[activePulseIdx]
                ? formatNumber(pulsePoints[activePulseIdx].donationCount)
                : formatNumber(totalGiftsSixMonths)}
            </span>
            <span className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
              {activePulseIdx !== null ? 'pledges in selected month' : 'pledges recorded in window'}
            </span>
          </div>

          {/* Interactive Telemetry Waveform SVG */}
          <div className="mt-4">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="h-24 w-full overflow-visible" role="img" aria-label="Contribution velocity waveform">
              <defs>
                <linearGradient id="sahaayPulseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {[0.25, 0.55, 0.85].map((r) => (
                <line
                  key={r}
                  x1={padX}
                  x2={svgW - padX}
                  y1={svgH * r}
                  y2={svgH * r}
                  stroke="var(--rule)"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
              ))}

              {pulseAreaPath && <path d={pulseAreaPath} fill="url(#sahaayPulseGrad)" />}
              {pulsePath && (
                <path
                  d={pulsePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {pulsePoints.map((p, idx) => {
                const active = activePulseIdx === idx;
                return (
                  <g
                    key={p.month}
                    className="cursor-pointer"
                    onMouseEnter={() => setActivePulseIdx(idx)}
                    onMouseLeave={() => setActivePulseIdx(null)}
                  >
                    <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={active ? 5 : 3.2}
                      fill={active ? 'var(--accent)' : 'var(--surface)'}
                      stroke="var(--accent)"
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Proportional Split Strip replacing Donut */}
        <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--rule)' }}>
          <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
            <span style={{ color: 'var(--text)' }}>
              Cash {cashPct}% ({formatINR(cashEntry.total)})
            </span>
            <span style={{ color: 'var(--sky-ink)' }}>
              In-Kind {kindPct}% ({formatNumber(kindEntry.total)} units)
            </span>
          </div>
          <div className="mt-2 flex h-2.5 w-full overflow-hidden gap-0.5">
            <div style={{ width: `${cashPct}%`, backgroundColor: 'var(--accent)' }} />
            <div style={{ width: `${kindPct}%`, backgroundColor: 'var(--sky)' }} />
          </div>
        </div>
      </div>

      {/* Instrument 3: Vertical Discrete-Block Severity Matrix */}
      <div className="sahaay-elevated p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded"
              style={{ backgroundColor: 'var(--raised)', color: 'var(--text)' }}
            >
              <Layers className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                Severity equalizer matrix
              </h3>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                Active camp deficit load by urgency tier
              </p>
            </div>
          </div>
          <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
            {formatNumber(totalNeeds)} open
          </span>
        </div>

        <div className="mt-6 grid grid-cols-4 gap-4">
          {charts.urgency.map((u) => {
            const sharePct = Math.round((u.count / totalNeeds) * 100);
            const activeBlocks = u.count === 0 ? 0 : Math.max(1, Math.round((u.count / maxUrgency) * 8));
            const color = urgencyColor[u.urgency] ?? 'var(--accent)';
            return (
              <div key={u.urgency} className="flex flex-col items-center">
                <div className="font-mono text-lg font-bold tabular-nums" style={{ color: 'var(--text)' }}>
                  {formatNumber(u.count)}
                </div>
                <div className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--muted)' }}>
                  {sharePct}%
                </div>

                {/* 8-block stacked architectural equalizer column */}
                <div className="mt-3 flex w-full max-w-[52px] flex-col-reverse gap-1">
                  {Array.from({ length: 8 }).map((_, bIdx) => {
                    const lit = bIdx < activeBlocks;
                    return (
                      <div
                        key={bIdx}
                        className="h-2.5 w-full"
                        style={{
                          backgroundColor: lit ? color : 'var(--ground)',
                          borderRadius: '1px',
                        }}
                      />
                    );
                  })}
                </div>

                <div className="mt-2.5 text-xs font-semibold" style={{ color }}>
                  {u.urgency}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Instrument 4: Campaign Runway Needle / Bullet Tracks */}
      <div className="sahaay-elevated p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded"
              style={{ backgroundColor: 'var(--raised)', color: 'var(--text)' }}
            >
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                Campaign funding runway
              </h3>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                Target completion across active drives
              </p>
            </div>
          </div>
          <span className="font-mono text-xs" style={{ color: 'var(--muted)' }}>
            Goal 100%
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {charts.campaigns.slice(0, 5).map((c) => (
            <div key={c.name}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-semibold" style={{ color: 'var(--text)' }}>
                  {c.name}
                </span>
                <span className="shrink-0 font-mono font-bold tabular-nums" style={{ color: 'var(--accent-ink)' }}>
                  {c.progressPct}%
                </span>
              </div>

              {/* Bullet needle track with target cap and square telemetry endpoint */}
              <div className="relative mt-2 flex h-3 items-center">
                <div className="h-[2px] w-full" style={{ backgroundColor: 'var(--border)' }} />
                <div
                  className="absolute left-0 h-[3px]"
                  style={{ width: `${c.progressPct}%`, backgroundColor: 'var(--accent)' }}
                />
                <div
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 border"
                  style={{
                    left: `${c.progressPct}%`,
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--accent)',
                  }}
                />
                <div
                  className="absolute right-0 h-3 w-[2px]"
                  style={{ backgroundColor: 'var(--text)' }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
