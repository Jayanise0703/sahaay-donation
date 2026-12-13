import type {
  AdminStats,
  AtlasData,
  Campaign,
  DashboardChartsData,
  Disaster,
  DisasterType,
  DistributionLog,
  Donation,
  DonationTrail,
  DonationType,
  IncidentDetail,
  InventoryItem,
  MatchingPlanEntry,
  Requirement,
  UrgencyLevel,
  User,
  UserRole,
} from '../types/donum';

const TOKEN_KEY = 'sahaay_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem('donum_session_token');
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem('donum_session_token');
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem('donum_session_token');
    }
  } catch {
    // ignore storage errors
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatINR(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-IN');
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeFull(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatElapsed(minutes: number): string {
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function getBatchSeal(id: number, isoDate: string): string {
  const seed = `${id}-${isoDate.slice(0, 10)}-SAHAAY`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `SHY-${String(id).padStart(4, '0')}-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export const api = {
  getOverview: () =>
    apiFetch<{ activeDisaster: Disaster | null; campaigns: Campaign[]; stats: AdminStats; atlas: AtlasData }>(
      '/api/public/overview'
    ),

  getAtlas: () => apiFetch<AtlasData>('/api/public/atlas'),

  me: () => apiFetch<{ user: User | null; activeDisaster: Disaster | null }>('/api/auth/me'),

  login: (username: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  register: (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
  }) =>
    apiFetch<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  updateProfile: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    address?: string;
    newPassword?: string;
  }) =>
    apiFetch<{ user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDonorDashboard: () =>
    apiFetch<{ myDonations: Donation[]; activeCampaigns: Campaign[]; activeDisaster: Disaster | null }>(
      '/api/donor/dashboard'
    ),

  createDonation: (payload: {
    type: DonationType;
    amountOrQuantity: number;
    itemName?: string;
    campaignId?: number | null;
    notes?: string;
  }) =>
    apiFetch<{ donation: Donation }>('/api/donations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getDonorTrail: () =>
    apiFetch<{ trails: DonationTrail[]; activeDisaster: Disaster | null }>('/api/donor/trail'),

  getVolunteerDashboard: () =>
    apiFetch<{
      pendingRequirements: Requirement[];
      traceableDonations: Array<{ donationId: number; itemName: string; remaining: number }>;
      myDistributions: DistributionLog[];
      recentDonations: Donation[];
      inventory: InventoryItem[];
      activeDisaster: Disaster | null;
    }>('/api/volunteer/dashboard'),

  logDistribution: (payload: {
    requirementId: number;
    quantity: number;
    donationId?: number | null;
    notes?: string;
  }) =>
    apiFetch<{ log: DistributionLog }>('/api/distributions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminDashboard: () =>
    apiFetch<{
      stats: AdminStats;
      charts: DashboardChartsData;
      matchingPlan: MatchingPlanEntry[];
      donations: Donation[];
      pendingRequirements: Requirement[];
      inventory: InventoryItem[];
      recentDistributions: DistributionLog[];
      campaigns: Campaign[];
      activeDisaster: Disaster | null;
    }>('/api/admin/dashboard'),

  addRequirement: (payload: {
    location: string;
    itemName: string;
    quantityNeeded: number;
    urgency: UrgencyLevel;
    campaignId?: number | null;
    disasterId?: number | null;
    description?: string;
  }) =>
    apiFetch<{ requirement: Requirement }>('/api/requirements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteAdminRecord: (entity: 'donation' | 'requirement' | 'distribution', id: number) =>
    apiFetch<{ ok: boolean }>(`/api/admin/${entity}/${id}`, { method: 'DELETE' }),

  getDisasters: () =>
    apiFetch<{ disasters: Disaster[]; activeDisaster: Disaster | null }>('/api/disasters'),

  createDisaster: (payload: { name: string; type: DisasterType; region: string; summary?: string }) =>
    apiFetch<{ disaster: Disaster }>('/api/disasters', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getIncidentDetail: (id: number) =>
    apiFetch<IncidentDetail & { campaigns: Campaign[]; activeDisaster: Disaster | null }>(`/api/disasters/${id}`),

  addIncidentNeed: (
    disasterId: number,
    payload: {
      location: string;
      itemName: string;
      quantityNeeded: number;
      urgency: UrgencyLevel;
      campaignId?: number | null;
      description?: string;
    }
  ) =>
    apiFetch<{ requirement: Requirement }>(`/api/disasters/${disasterId}/needs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  closeDisaster: (disasterId: number) =>
    apiFetch<{ incident: Disaster }>(`/api/disasters/${disasterId}/close`, { method: 'POST' }),
};
