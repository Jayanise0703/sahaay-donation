import { ArrowRight, Siren } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, formatElapsed } from '../api/client';
import type { AppRoute } from '../components/Navbar';
import { StatusLabel } from '../components/StatusLabel';
import type { Disaster, DisasterType, User } from '../types/donum';

interface DisastersPageProps {
  user: User | null;
  navigate: (to: AppRoute) => void;
  onDataChanged: () => void;
}

const DISASTER_TYPES: DisasterType[] = ['Flood', 'Earthquake', 'Cyclone', 'Fire', 'Drought', 'Pandemic', 'Other'];

export function DisastersPage({ user, navigate, onDataChanged }: DisastersPageProps) {
  const [disasters, setDisasters] = useState<Disaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<DisasterType>('Flood');
  const [region, setRegion] = useState('');
  const [summary, setSummary] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getDisasters();
      setDisasters(res.disasters);
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to load incidents.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDeclare = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await api.createDisaster({ name, type, region, summary: summary.trim() || undefined });
      setName('');
      setRegion('');
      setSummary('');
      onDataChanged();
      navigate(`/incident/${res.disaster.disasterId}`);
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Could not declare disaster.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* Jewel Crimson Emergency Header Band */}
      <section className="relative overflow-hidden bg-[#6e0f1c] px-4 pb-24 pt-12 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-[#871828] opacity-60" />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full bg-[#871828] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb4ba]">
            Emergency Command Network
          </span>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Disaster Incidents
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            Active emergencies surface live alerts across workspaces and coordinate dedicated camp needs inside one
            command room.
          </p>
        </div>
      </section>

      {/* Curved Wave -> Warm Parchment Incident Board */}
      <section className="relative px-4 pb-16 pt-4 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--parchment)' }}>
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
          {feedback && (
            <div
              role="alert"
              className="mb-6 rounded-2xl px-4 py-3 text-sm font-medium"
              style={{
                backgroundColor: feedback.kind === 'ok' ? 'var(--ok-soft)' : 'var(--danger-soft)',
                color: feedback.kind === 'ok' ? 'var(--ok)' : 'var(--danger)',
              }}
            >
              {feedback.text}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-12">
            <section className={user?.role === 'Admin' ? 'space-y-5 lg:col-span-7' : 'space-y-5 lg:col-span-12'}>
              {loading ? (
                <div className="sahaay-elevated p-10 text-center text-sm" style={{ color: 'var(--muted)' }}>
                  Loading incidents...
                </div>
              ) : disasters.length === 0 ? (
                <div className="sahaay-elevated p-10 text-center text-sm" style={{ color: 'var(--muted)' }}>
                  No disasters declared.
                </div>
              ) : (
                disasters.map((d) => (
                  <article
                    key={d.disasterId}
                    className="sahaay-elevated p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--accent-ink)' }}>
                          {d.type} · {d.region} · Elapsed {formatElapsed(d.elapsedMinutes)}
                        </div>
                        <h2 className="mt-1.5 font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>
                          {d.name}
                        </h2>
                      </div>
                      <StatusLabel value={d.status} />
                    </div>

                    {d.summary && (
                      <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>
                        {d.summary}
                      </p>
                    )}

                    <div
                      className="mt-5 flex items-center justify-between border-t pt-4 text-xs"
                      style={{ borderColor: 'var(--rule)' }}
                    >
                      <span style={{ color: 'var(--muted)' }}>Declared {d.declaredLabel}</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/incident/${d.disasterId}`)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#141210] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#8a1220]"
                      >
                        Open command room
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>

            {user?.role === 'Admin' && (
              <section className="sahaay-elevated p-6 sm:p-7 lg:col-span-5">
                <div className="flex items-center gap-2.5">
                  <Siren className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                  <h2 className="font-display text-xl font-bold" style={{ color: 'var(--text)' }}>
                    Declare new incident
                  </h2>
                </div>
                <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                  Declaring an emergency activates the shared incident notice and opens a response room.
                </p>

                <form onSubmit={handleDeclare} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Incident name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Odisha Cyclone Dana Response"
                      className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                        Hazard type
                      </label>
                      <select
                        value={type}
                        onChange={(e) => setType(e.target.value as DisasterType)}
                        className="sahaay-input w-full px-3 py-2.5 text-sm"
                      >
                        {DISASTER_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                        Affected region
                      </label>
                      <input
                        type="text"
                        required
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        placeholder="Districts / State"
                        className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Operational summary
                    </label>
                    <textarea
                      rows={3}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Situation brief, relief camps active, primary needs..."
                      className="sahaay-input w-full px-3.5 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="sahaay-btn-primary w-full px-5 py-2.5 text-sm disabled:opacity-60"
                  >
                    {submitting ? 'Declaring...' : 'Declare emergency incident'}
                  </button>
                </form>
              </section>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
