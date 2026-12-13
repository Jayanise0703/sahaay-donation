export type UserRole = 'Admin' | 'Donor' | 'Volunteer';
export type CampaignStatus = 'Planning' | 'Active' | 'Completed' | 'Cancelled';
export type UrgencyLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type RequirementStatus = 'Pending' | 'Partially Met' | 'Fulfilled';
export type DonationType = 'Cash' | 'Kind';
export type DonationStatus = 'Received' | 'Allocated' | 'Delivered';
export type DisasterType = 'Flood' | 'Earthquake' | 'Cyclone' | 'Fire' | 'Drought' | 'Pandemic' | 'Other';

export interface Organization {
  orgId: number;
  orgName: string;
  type: 'NGO' | 'Corporate Sponsor' | 'Government';
  country: string;
}

export interface User {
  userId: number;
  orgId: number | null;
  username: string;
  email: string;
  role: UserRole;
  fullName: string;
  phone: string | null;
  address: string | null;
  active: boolean;
  createdAt: string;
}

export interface Disaster {
  disasterId: number;
  name: string;
  type: DisasterType;
  region: string;
  summary: string | null;
  status: 'Active' | 'Closed';
  declaredBy: number | null;
  declaredAt: string;
  closedAt: string | null;
  declaredLabel: string;
  elapsedMinutes: number;
}

export interface Campaign {
  campaignId: number;
  orgId: number;
  orgName: string;
  name: string;
  description: string;
  targetAmount: number;
  raisedAmount: number;
  startDate: string;
  endDate: string;
  status: CampaignStatus;
  disasterId: number | null;
  progressPercent: number;
  donationCount: number;
}

export interface Warehouse {
  warehouseId: number;
  orgId: number;
  name: string;
  location: string;
  capacity: number;
  managerName: string;
}

export interface InventoryItem {
  itemId: number;
  warehouseId: number | null;
  warehouseName: string;
  warehouseLocation: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  stockStatus: 'OUT_OF_STOCK' | 'CRITICAL' | 'LOW' | 'ADEQUATE';
  lastUpdated: string;
}

export interface Requirement {
  requirementId: number;
  campaignId: number | null;
  campaignName: string;
  disasterId: number | null;
  location: string;
  itemName: string;
  quantityNeeded: number;
  quantityFulfilled: number;
  urgency: UrgencyLevel;
  status: RequirementStatus;
  description: string | null;
  fulfillmentPercent: number;
  createdAt: string;
}

export interface Donation {
  donationId: number;
  donorId: number;
  donorName: string;
  campaignId: number | null;
  campaignName: string | null;
  type: DonationType;
  itemName: string | null;
  amountOrQuantity: number;
  status: DonationStatus;
  notes: string | null;
  donationDate: string;
  transactionId?: string;
}

export interface DistributionLog {
  logId: number;
  donationId: number | null;
  requirementId: number;
  volunteerId: number;
  volunteerName: string;
  location: string;
  itemName: string;
  quantityDistributed: number;
  notes: string | null;
  distributedAt: string;
  clientUuid: string | null;
  recordedAt: string | null;
}

export interface TrailStop {
  location: string;
  needItem: string;
  quantity: number;
  deliveredAt: string;
  volunteerName: string;
  notes: string | null;
}

export interface DonationTrail {
  donationId: number;
  itemName: string;
  amount: number;
  delivered: number;
  remaining: number;
  status: DonationStatus;
  progressPercent: number;
  donationDate: string;
  campaignName: string | null;
  stops: TrailStop[];
}

export interface MatchingPlanEntry {
  requirementId: number;
  location: string;
  itemName: string;
  urgency: UrgencyLevel;
  quantityNeeded: number;
  availableStock: number;
  canFulfill: number;
  matchType: 'FULL' | 'PARTIAL' | 'NONE';
  priorityScore: number;
  campaignName: string;
  suggestion: string;
}

export interface AdminStats {
  totalUsers: number;
  totalDonors: number;
  totalVolunteers: number;
  totalDonations: number;
  totalCashRaised: number;
  activeCampaigns: number;
  pendingRequirements: number;
  totalDistributions: number;
  lowStockItems: number;
  totalOrganizations: number;
}

export interface DashboardChartsData {
  trends: Array<{ month: string; cashTotal: number; goodsTotal: number; donationCount: number }>;
  donationTypes: Array<{ type: DonationType; count: number; total: number }>;
  urgency: Array<{ urgency: UrgencyLevel; count: number }>;
  campaigns: Array<{ name: string; orgName: string; targetAmount: number; raisedAmount: number; progressPct: number; donationCount: number }>;
}

export interface IncidentDetail {
  incident: Disaster;
  stats: {
    cashRaised: number;
    totalNeeds: number;
    openNeeds: number;
    deliveries: number;
    volunteers: number;
  };
  needs: Requirement[];
  deliveries: DistributionLog[];
}

export interface AtlasWarehouseNode {
  warehouseId: number;
  name: string;
  location: string;
  lat: number;
  lng: number;
  totalUnits: number;
  lowStockCount: number;
  topItems: Array<{ itemName: string; quantity: number; unit: string }>;
}

export interface AtlasNeedNode {
  requirementId: number;
  location: string;
  itemName: string;
  urgency: UrgencyLevel;
  remaining: number;
  fulfillmentPercent: number;
  campaignName: string;
  disasterId: number | null;
  lat: number;
  lng: number;
  bestDepot: {
    warehouseId: number;
    warehouseName: string;
    distanceKm: number;
    availableStock: number;
    etaHours: number;
    coveragePercent: number;
  } | null;
}

export interface AtlasData {
  warehouses: AtlasWarehouseNode[];
  needs: AtlasNeedNode[];
  activeDisaster: Disaster | null;
}

