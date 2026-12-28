const fs = require('fs');
const path = 'src/app/modules/dashboard/pages/dashboard/dashboard.html';
let html = fs.readFileSync(path, 'utf8');

html = html.replace(/<app-chart-card title="Revenue Trend"([^>]*) \(refresh\)="refreshRevenueTrend\(\)">/, '<app-chart-card title="Revenue Trend" [loading]="isRefreshing[\'revenueTrend\']" (refresh)="refreshChart(\'revenueTrend\')">');
html = html.replace(/<app-chart-card title="State-wise Revenue"([^>]*) \(refresh\)="refreshStateRevenue\(\)">/, '<app-chart-card title="State-wise Revenue" [loading]="isRefreshing[\'stateRevenue\']" (refresh)="refreshChart(\'stateRevenue\')">');
html = html.replace(/<app-chart-card title="Complaint Analysis"([^>]*) \(refresh\)="refreshComplaintAnalysis\(\)">/, '<app-chart-card title="Complaint Analysis" [loading]="isRefreshing[\'complaintAnalysis\']" (refresh)="refreshChart(\'complaintAnalysis\')">');
html = html.replace(/<app-chart-card title="Worker Productivity"([^>]*) \(refresh\)="refreshWorkerProductivity\(\)">/, '<app-chart-card title="Worker Productivity" [loading]="isRefreshing[\'workerProductivity\']" (refresh)="refreshChart(\'workerProductivity\')">');
html = html.replace(/<app-chart-card title="District Revenue"([^>]*) \(refresh\)="refreshDistrictRevenue\(\)">/, '<app-chart-card title="District Revenue" [loading]="isRefreshing[\'districtRevenue\']" (refresh)="refreshChart(\'districtRevenue\')">');
html = html.replace(/<app-chart-card title="Demand vs Supply Analysis"([^>]*) \(refresh\)="refreshDemandAnalysis\(\)">/, '<app-chart-card title="Demand vs Supply Analysis" [loading]="isRefreshing[\'demandAnalysis\']" (refresh)="refreshChart(\'demandAnalysis\')">');

fs.writeFileSync(path, html);
