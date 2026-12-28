import { Location } from './location.model';

export interface AnalyticsData {
  id: string;
  metric: string;
  value: number;
  previousValue: number;
  change: number;
  changePercent: number;
  period: string;
  locationId?: string;
  location?: Location;
  timestamp: Date;
}

export interface DashboardStats {
  totalRevenue: number;
  revenueChange: number;
  totalProfit: number;
  profitChange: number;
  totalExpense: number;
  expenseChange: number;
  totalBookings: number;
  bookingsChange: number;
  totalComplaints: number;
  complaintsChange: number;
  activeWorkers: number;
  workersChange: number;
  totalCustomers: number;
  customersChange: number;
  pendingLeads: number;
  leadsChange: number;
  activeAMC: number;
  amcChange: number;
  lowStockItems: number;
  lowStockChange: number;
  
  completeBookings: number;
  notCompleteBookings: number;
  bookingRatio: number;
  liveComplaints: number;
  
  pendingComplaints: number;
  completeComplaints: number;
  totalWorkers: number;
  liveWorkers: number;
  
  deactiveWorkers: number;
  todayEnrolledCustomers: number;
}

export interface ChartData {
  series: { name: string; data: number[] }[];
  categories: string[];
}

export interface DashboardAnalytics {
  revenueTrend: ChartData;
  stateWiseRevenue: ChartData;
  complaintAnalysis: ChartData;
  workerProductivity: ChartData;
  districtRevenue: ChartData;
  demandAnalysis: ChartData;
}

export interface SecurityEvent {
  id: string;
  type: 'login' | 'login_failed' | 'permission_change' | 'data_export' | 'suspicious_activity' | 'password_change';
  severity: 'info' | 'warning' | 'critical';
  userId?: string;
  userName?: string;
  ipAddress: string;
  userAgent: string;
  description: string;
  locationId?: string;
  location?: Location;
  timestamp: Date;
}

export interface QAInspection {
  id: string;
  bookingId: string;
  bookingNumber: string;
  inspectorId: string;
  inspectorName: string;
  rating: number;
  checklistScore: number;
  issues: string[];
  status: 'pending' | 'passed' | 'failed' | 'needs_improvement';
  locationId: string;
  location?: Location;
  inspectedAt: Date;
  createdAt: Date;
}
