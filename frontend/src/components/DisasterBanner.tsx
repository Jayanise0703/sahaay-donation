import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { Disaster } from '../types/donum';
import type { AppRoute } from './Navbar';

interface DisasterBannerProps {
  disaster: Disaster | null;
  navigate: (to: AppRoute) => void;
  canViewIncident: boolean;
}

export function DisasterBanner({ disaster, navigate }: DisasterBannerProps) {
  if (!disaster || disaster.status !== 'Active') return null;

  return (
    <div className="border-b border-white/10 bg-[#141414] text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#ff8259]" />
          <span className="font-bold text-[#ff8259]">Active Emergency</span>
          <span aria-hidden="true" className="text-white/40">
            ·
          </span>
          <span className="font-semibold text-white">{disaster.name}</span>
          <span className="text-white/65">({disaster.region})</span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/incident/${disaster.disasterId}`)}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-white whitespace-nowrap hover:underline"
        >
          Open command room
          <ArrowRight className="h-3.5 w-3.5 text-[#ff8259]" />
        </button>
      </div>
    </div>
  );
}
