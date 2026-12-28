/** Matches the FinanceDashboardResponse returned by GET /Finance/dashboard. */
export interface FinanceDashboard {
  todayRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  totalRevenue: number;
  pendingPaymentsCount: number;
  failedPaymentsCount: number;
  totalRefunds: number;
  totalWorkerPayout: number;
  totalPlatformEarnings: number;
  totalTransactionsCount: number;
}
