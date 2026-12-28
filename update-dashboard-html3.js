const fs = require('fs');
const path = 'src/app/modules/dashboard/pages/dashboard/dashboard.html';
let html = fs.readFileSync(path, 'utf8');

// Row 1
html = html.replace(/<app-chart-card title="Revenue Trend"([^>]*)>/, '<app-chart-card title="Revenue Trend" subtitle="Monthly revenue vs expenses" [loading]="isRefreshing[\'revenueTrend\']" (download)="downloadChart(revenueChart, \'revenue-trend\')" (view)="viewChart(\'Revenue Trend\', \'Monthly revenue vs expenses\', revenueTrendChart)" (refresh)="refreshChart(\'revenueTrend\')">');
html = html.replace(/<app-chart-card title="State-wise Revenue"([^>]*)>/, '<app-chart-card title="State-wise Revenue" subtitle="Revenue by state (Lakhs)" [loading]="isRefreshing[\'stateRevenue\']" (download)="downloadChart(stateChart, \'state-revenue\')" (view)="viewChart(\'State-wise Revenue\', \'Revenue by state (Lakhs)\', stateRevenueChart)" (refresh)="refreshChart(\'stateRevenue\')">');

// Row 2
html = html.replace(/<app-chart-card title="Complaint Analysis"([^>]*)>/, '<app-chart-card title="Complaint Analysis" subtitle="By category and status" [loading]="isRefreshing[\'complaintAnalysis\']" (download)="downloadChart(complaintChart, \'complaint-analysis\')" (view)="viewChart(\'Complaint Analysis\', \'By category and status\', complaintAnalysisChart)" (refresh)="refreshChart(\'complaintAnalysis\')">');
html = html.replace(/<app-chart-card title="Worker Productivity"([^>]*)>/, '<app-chart-card title="Worker Productivity" subtitle="Jobs completed & on-time rate" [loading]="isRefreshing[\'workerProductivity\']" (download)="downloadChart(workerChart, \'worker-productivity\')" (view)="viewChart(\'Worker Productivity\', \'Jobs completed & on-time rate\', workerProductivityChart)" (refresh)="refreshChart(\'workerProductivity\')">');
html = html.replace(/<app-chart-card title="District Revenue"([^>]*)>/, '<app-chart-card title="District Revenue" subtitle="Revenue distribution by district" [loading]="isRefreshing[\'districtRevenue\']" (download)="downloadChart(districtChart, \'district-revenue\')" (view)="viewChart(\'District Revenue\', \'Revenue distribution by district\', districtRevenueChart)" (refresh)="refreshChart(\'districtRevenue\')">');

// Row 3
html = html.replace(/<app-chart-card title="Demand vs Supply Analysis"([^>]*)>/, '<app-chart-card title="Demand vs Supply Analysis" subtitle="Service demand vs worker supply" [loading]="isRefreshing[\'demandAnalysis\']" (download)="downloadChart(demandChart, \'demand-supply\')" (view)="viewChart(\'Demand vs Supply Analysis\', \'Service demand vs worker supply\', demandAnalysisChart)" (refresh)="refreshChart(\'demandAnalysis\')">');

fs.writeFileSync(path, html);
