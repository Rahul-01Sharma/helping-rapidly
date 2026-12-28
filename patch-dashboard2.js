const fs = require('fs');
const path = 'src/app/modules/dashboard/pages/dashboard/dashboard.ts';
let code = fs.readFileSync(path, 'utf8');

const methods = \
  private dialog = inject(MatDialog);

  downloadChart(chartRef: ChartComponent | any, filename: string) {
    if (!chartRef) return;
    chartRef.dataURI().then(({ imgURI }: { imgURI: string }) => {
      const a = document.createElement('a');
      a.href = imgURI;
      a.download = filename + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }).catch(() => {
      console.error('Failed to download chart');
    });
  }

  viewChart(title: string, subtitle: string, chartOptions: any) {
    this.dialog.open(ChartDialog, {
      width: '80vw',
      height: '80vh',
      maxWidth: '100vw',
      data: { title, subtitle, chartOptions }
    });
  }

  refreshRevenueTrend() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
  refreshStateRevenue() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
  refreshComplaintAnalysis() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
  refreshWorkerProductivity() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
  refreshDistrictRevenue() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
  refreshDemandAnalysis() {
    this.dashboardService.reloadData(this.currentStartDate, this.currentEndDate);
  }
\;

code = code.replace(/export class Dashboard implements OnInit \{/, 'export class Dashboard implements OnInit {' + methods);
fs.writeFileSync(path, code);
