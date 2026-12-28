const fs = require('fs');

const tsPath = 'src/app/modules/dashboard/pages/dashboard/dashboard.ts';
let ts = fs.readFileSync(tsPath, 'utf8');

if (!ts.includes('isRefreshing')) {
    ts = ts.replace(/export class Dashboard implements OnInit \{/, `export class Dashboard implements OnInit {
  isRefreshing: Record<string, boolean> = {};

  downloadChart(chartRef: any, filename: string) {
    if (!chartRef) return;
    chartRef.dataURI().then(({ imgURI }: any) => {
      const a = document.createElement('a');
      a.href = imgURI;
      a.download = filename + '.png';
      a.click();
    });
  }

  viewChart(title: string, subtitle: string, chartData: any) {
    this.dialog.open(ChartDialog, {
      width: '900px',
      data: { title, subtitle, chartData }
    });
  }

  refreshChart(id: string) {
    this.isRefreshing[id] = true;
    setTimeout(() => {
      this.isRefreshing[id] = false;
    }, 1000);
  }
`);
}

// Add imports
if (!ts.includes('ChartComponent')) {
    ts = `import { ChartComponent } from 'ng-apexcharts';\n` + ts;
}
if (!ts.includes('ChartDialog')) {
    ts = `import { ChartDialog } from '../../../../shared/dialogs/chart-dialog/chart-dialog';\n` + ts;
}
if (!ts.includes('MatDialog')) {
    ts = `import { MatDialog } from '@angular/material/dialog';\n` + ts;
}

if (!ts.includes('private dialog = inject(MatDialog)')) {
    ts = ts.replace(/export class Dashboard implements OnInit \{/, `export class Dashboard implements OnInit {\n  private dialog = inject(MatDialog);\n`);
}

if (!ts.includes('signal,')) {
    ts = ts.replace(/import \{ Component,/, `import { Component, signal,`);
} else if (ts.includes('import { Component ') && !ts.includes('signal ')) {
    ts = ts.replace(/import \{ Component /, `import { Component, signal `);
}

if (!ts.includes('ToastService')) {
    ts = `import { ToastService } from '../../../../services/toast.service';\n` + ts;
}

fs.writeFileSync(tsPath, ts);
