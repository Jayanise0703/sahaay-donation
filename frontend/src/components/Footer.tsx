import { Moon, ShieldCheck, Sun } from 'lucide-react';
import type { User } from '../types/donum';
import type { AppRoute } from './Navbar';

interface FooterProps {
  navigate: (to: AppRoute) => void;
  user: User | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Footer({ navigate, user, theme, onToggleTheme }: FooterProps) {
  return (
    <footer className="relative mt-16 bg-[#8a1220] text-white">
      {/* Sweeping curved wave transition into crimson footer */}
      <svg
        className="pointer-events-none absolute -top-12 left-0 block h-14 w-full"
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,42.7C672,32,768,32,864,42.7C960,53,1056,75,1152,80C1248,85,1344,75,1392,69.3L1440,64L1440,100L1392,100C1344,100,1248,100,1152,100C1056,100,960,100,864,100C768,100,672,100,576,100C480,100,384,100,288,100C192,100,96,100,48,100L0,100Z"
          fill="#8a1220"
        />
      </svg>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-2xl font-bold tracking-tight text-white"
          >
            Sahaay<span className="text-[#ff8259]">.</span>
          </button>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/75">
            Humanitarian relief &amp; dispatch atlas connecting verified donors, regional warehouses, and disaster camp
            coordinators across India.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-white/80">
            <ShieldCheck className="h-4 w-4 text-[#4ade80]" />
            Section 80G Registered · Verified Trail
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Dispatch</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li>
              <button type="button" onClick={() => navigate('/')} className="transition-colors hover:text-white">
                Home Spotlight
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/campaigns')} className="transition-colors hover:text-white">
                Partner Campaigns
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/atlas')} className="transition-colors hover:text-white">
                Live India Atlas
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/disasters')} className="transition-colors hover:text-white">
                Active Incidents
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Workspaces</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            {user ? (
              <>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(user.role === 'Admin' ? '/admin' : user.role === 'Volunteer' ? '/volunteer' : '/donor')
                    }
                    className="transition-colors hover:text-white"
                  >
                    Open {user.role} Console
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/profile')} className="transition-colors hover:text-white">
                    Account Profile
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <button type="button" onClick={() => navigate('/login')} className="transition-colors hover:text-white">
                    Sign in
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/register')} className="transition-colors hover:text-white">
                    Create account
                  </button>
                </li>
              </>
            )}
            <li>
              <button type="button" onClick={() => navigate('/incident/1')} className="transition-colors hover:text-white">
                Incident Command #1
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Appearance</h4>
          <p className="mt-4 text-xs leading-relaxed text-white/70">
            Switch between warm editorial parchment and high-contrast obsidian telemetry surfaces.
          </p>
          <button
            type="button"
            onClick={onToggleTheme}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#141210] shadow-md transition-transform hover:-translate-y-0.5"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      </div>

      <div className="border-t border-white/15 px-4 py-5 text-center text-xs text-white/65">
        © {new Date().getFullYear()} Sahaay Humanitarian Relief &amp; Dispatch Atlas. Built for verifiable disaster
        response.
      </div>
    </footer>
  );
}
