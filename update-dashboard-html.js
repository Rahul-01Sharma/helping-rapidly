const fs = require('fs');
const path = 'src/app/modules/dashboard/pages/dashboard/dashboard.html';
let html = fs.readFileSync(path, 'utf8');

// Row 1
html = html.replace(/<app-chart-card title="Revenue Trend" subtitle="Monthly revenue vs expenses">/, '<app-chart-card title="Revenue Trend" subtitle="Monthly revenue vs expenses" (download)="downloadChart(revenueChart, \'revenue-trend\')" (view)="viewChart(\'Revenue Trend\', \'Monthly revenue vs expenses\', revenueTrendChart)" (refresh)="refreshRevenueTrend()">');
html = html.replace(/<apx-chart\s+\[series\]="revenueTrendChart/, '<apx-chart #revenueChart\n            [series]="revenueTrendChart');

html = html.replace(/<app-chart-card title="State-wise Revenue" subtitle="Revenue by state \(Lakhs\)">/, '<app-chart-card title="State-wise Revenue" subtitle="Revenue by state (Lakhs)" (download)="downloadChart(stateChart, \'state-revenue\')" (view)="viewChart(\'State-wise Revenue\', \'Revenue by state (Lakhs)\', stateRevenueChart)" (refresh)="refreshStateRevenue()">');
html = html.replace(/<apx-chart\s+\[series\]="stateRevenueChart/, '<apx-chart #stateChart\n            [series]="stateRevenueChart');

// Row 2
html = html.replace(/<app-chart-card title="Complaint Analysis" subtitle="By category and status">/, '<app-chart-card title="Complaint Analysis" subtitle="By category and status" (download)="downloadChart(complaintChart, \'complaint-analysis\')" (view)="viewChart(\'Complaint Analysis\', \'By category and status\', complaintAnalysisChart)" (refresh)="refreshComplaintAnalysis()">');
html = html.replace(/<apx-chart\s+\[series\]="complaintAnalysisChart/, '<apx-chart #complaintChart\n            [series]="complaintAnalysisChart');

html = html.replace(/<app-chart-card title="Worker Productivity" subtitle="Jobs completed & on-time rate">/, '<app-chart-card title="Worker Productivity" subtitle="Jobs completed & on-time rate" (download)="downloadChart(workerChart, \'worker-productivity\')" (view)="viewChart(\'Worker Productivity\', \'Jobs completed & on-time rate\', workerProductivityChart)" (refresh)="refreshWorkerProductivity()">');
html = html.replace(/<apx-chart\s+\[series\]="workerProductivityChart/, '<apx-chart #workerChart\n            [series]="workerProductivityChart');

html = html.replace(/<app-chart-card title="District Revenue" subtitle="Revenue distribution by district">/, '<app-chart-card title="District Revenue" subtitle="Revenue distribution by district" (download)="downloadChart(districtChart, \'district-revenue\')" (view)="viewChart(\'District Revenue\', \'Revenue distribution by district\', districtRevenueChart)" (refresh)="refreshDistrictRevenue()">');
html = html.replace(/<apx-chart\s+\[series\]="districtRevenueChart/, '<apx-chart #districtChart\n            [series]="districtRevenueChart');

// Row 3
html = html.replace(/<app-chart-card title="Demand vs Supply Analysis" subtitle="Service demand vs worker supply">/, '<app-chart-card title="Demand vs Supply Analysis" subtitle="Service demand vs worker supply" (download)="downloadChart(demandChart, \'demand-supply\')" (view)="viewChart(\'Demand vs Supply Analysis\', \'Service demand vs worker supply\', demandAnalysisChart)" (refresh)="refreshDemandAnalysis()">');
html = html.replace(/<apx-chart\s+\[series\]="demandAnalysisChart/, '<apx-chart #demandChart\n            [series]="demandAnalysisChart');

fs.writeFileSync(path, html);
