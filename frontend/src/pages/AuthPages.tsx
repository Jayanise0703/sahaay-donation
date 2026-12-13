import { Eye, EyeOff, HeartHandshake, ShieldCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import { CAMPAIGN_IMAGES, EditorialImage } from '../components/EditorialImage';
import type { AppRoute } from '../components/Navbar';
import type { User, UserRole } from '../types/donum';

interface AuthPagesProps {
  mode: 'login' | 'register';
  navigate: (to: AppRoute) => void;
  onAuthenticated: (token: string, user: User) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    roleTitle: 'Operations Lead',
    name: 'Jayani',
    email: 'jayani@sahaay.org',
    username: 'jayani',
    password: 'admin123',
    icon: ShieldCheck,
  },
  {
    label: 'Donor',
    roleTitle: 'Donor & Trail',
    name: 'Hailey',
    email: 'hailey@sahaay.org',
    username: 'hailey',
    password: 'donor123',
    icon: HeartHandshake,
  },
  {
    label: 'Volunteer',
    roleTitle: 'Field Dispatch',
    name: 'Hazel',
    email: 'hazel@sahaay.org',
    username: 'hazel',
    password: 'vol123',
    icon: Truck,
  },
];

export function AuthPages({ mode, navigate, onAuthenticated }: AuthPagesProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('Donor');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitLogin = async (u: string, p: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(u, p);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginForm = (e: React.FormEvent) => {
    e.preventDefault();
    submitLogin(username, password);
  };

  const handleRegisterForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({
        fullName,
        username,
        email,
        password,
        role,
        phone: phone.trim() || undefined,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="w-full overflow-x-hidden">
      <section className="relative overflow-hidden bg-[#6e0f1c] px-4 pb-24 pt-10 text-white sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-[#871828] opacity-60" />
          <div className="absolute -right-16 top-0 h-80 w-80 rounded-full bg-[#871828] opacity-40" />
        </div>
        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#ffb4ba]">
            Sahaay Verified Network Access
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {isLogin ? 'Sign in to coordinate relief' : 'Join India’s verified relief network'}
          </h1>
        </div>
      </section>

      <section className="relative px-4 pb-16 pt-2 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--parchment)' }}>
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

        <main className="relative z-10 mx-auto -mt-12 max-w-5xl">
          <div className="grid overflow-hidden rounded-[28px] border shadow-2xl lg:grid-cols-12" style={{ borderColor: 'var(--border)' }}>
            {/* Left Documentary Editorial Visual Panel */}
            <div
              className="relative flex min-h-[260px] flex-col justify-between overflow-hidden lg:col-span-5 lg:min-h-[540px]"
              style={{ backgroundColor: '#6e0f1c' }}
            >
          <EditorialImage
            src={isLogin ? CAMPAIGN_IMAGES.depot : CAMPAIGN_IMAGES.wayanad}
            alt={isLogin ? 'Sahaay regional warehouse logistics depot' : 'Sahaay community reconstruction site in Wayanad'}
            fallbackTitle="Sahaay Relief Network"
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(110,15,28,0.45) 0%, rgba(20,14,14,0.88) 70%, rgba(15,15,15,0.96) 100%)',
            }}
          />

          <div className="relative z-10 p-7 sm:p-8">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ffb4ba]">
              Sahaay Network Access
            </span>
          </div>

          <div className="relative z-10 p-7 sm:p-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {isLogin ? 'Coordinate aid from depot to camp.' : 'Join India’s verified relief network.'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-white/80">
              {isLogin
                ? 'Review live incident deficits, fund active partner campaigns, and verify every camp handover in real time.'
                : 'Create a donor profile to trace every relief batch or enroll as a field volunteer to confirm deliveries.'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/20 pt-4 text-white">
              <div>
                <div className="font-display text-lg font-bold tabular-nums">6</div>
                <div className="text-[11px] text-white/70">Regional hubs</div>
              </div>
              <div>
                <div className="font-display text-lg font-bold tabular-nums">8</div>
                <div className="text-[11px] text-white/70">Active drives</div>
              </div>
              <div>
                <div className="font-display text-lg font-bold tabular-nums text-[#4ade80]">100%</div>
                <div className="text-[11px] text-white/70">Trail audit</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth Workspace */}
        <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-7" style={{ backgroundColor: 'var(--surface)' }}>
          <div>
            {/* Segmented Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--rule)' }}>
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text)' }}>
                  {isLogin ? 'Sign in to Sahaay' : 'Create your account'}
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
                  {isLogin ? 'Enter your username or email to open your console.' : 'Select a role and complete your profile.'}
                </p>
              </div>

              <div
                className="inline-flex rounded-full border p-1"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--ground)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    navigate('/login');
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                  style={{
                    backgroundColor: isLogin ? 'var(--crimson)' : 'transparent',
                    color: isLogin ? '#FFFFFF' : 'var(--muted)',
                  }}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    navigate('/register');
                  }}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                  style={{
                    backgroundColor: !isLogin ? 'var(--crimson)' : 'transparent',
                    color: !isLogin ? '#FFFFFF' : 'var(--muted)',
                  }}
                >
                  Sign up
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded px-4 py-3 text-sm font-medium"
                style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
              >
                {error}
              </div>
            )}

            {isLogin ? (
              <form onSubmit={handleLoginForm} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-username" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Username or email
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. jayani@sahaay.org or hailey"
                    className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="sahaay-input w-full py-2.5 pl-3.5 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3"
                      style={{ color: 'var(--muted)' }}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="sahaay-btn-primary w-full px-5 py-2.5 text-sm disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign in to console'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterForm} className="mt-6 space-y-4">
                <div>
                  <span className="mb-2 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Select account role
                  </span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        {
                          value: 'Donor',
                          title: 'Donor',
                          desc: 'Fund active relief drives & verify delivery trails',
                          icon: HeartHandshake,
                        },
                        {
                          value: 'Volunteer',
                          title: 'Volunteer',
                          desc: 'Dispatch depot stock & confirm camp handovers',
                          icon: Truck,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = role === opt.value;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRole(opt.value)}
                          className="flex items-start gap-3 rounded border p-3.5 text-left transition-colors"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: active ? 'var(--accent-soft)' : 'var(--ground)',
                          }}
                        >
                          <span
                            className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded"
                            style={{
                              backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                              color: active ? '#FFFFFF' : 'var(--muted)',
                            }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                              {opt.title}
                            </div>
                            <div className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--muted)' }}>
                              {opt.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Full name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Kavita Nair"
                      className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-username" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Username
                    </label>
                    <input
                      id="reg-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="kavita.nair"
                      className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Email address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="kavita@example.org"
                      className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                      Phone (optional)
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91-98..."
                      className="sahaay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                    Password (minimum 6 characters)
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="sahaay-input w-full py-2.5 pl-3.5 pr-10 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 flex items-center px-3"
                      style={{ color: 'var(--muted)' }}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="sahaay-btn-primary w-full px-5 py-2.5 text-sm disabled:opacity-60"
                >
                  {loading ? 'Creating account...' : 'Create Sahaay account'}
                </button>
              </form>
            )}
          </div>

          {/* One-Click Demo Access Section */}
          {isLogin && (
            <div className="mt-8 border-t pt-5" style={{ borderColor: 'var(--rule)' }}>
              <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--muted)' }}>
                <span>Instant workspace access</span>
                <span>Click any role to sign in</span>
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.username}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setUsername(acc.username);
                        setPassword(acc.password);
                        submitLogin(acc.username, acc.password);
                      }}
                      className="flex flex-col justify-between rounded-2xl border p-3 text-left transition-colors hover:border-[var(--accent)]"
                      style={{ backgroundColor: 'var(--ground)', borderColor: 'var(--border)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                          {acc.name}
                        </span>
                        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      </div>
                      <div className="mt-1 truncate font-mono text-[10px]" style={{ color: 'var(--muted)' }}>
                        {acc.email}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10px] font-semibold">
                        <span style={{ color: 'var(--accent-ink)' }}>{acc.label}</span>
                        <span className="font-mono" style={{ color: 'var(--muted)' }}>
                          {acc.password}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
        </main>
      </section>
    </div>
  );
}
