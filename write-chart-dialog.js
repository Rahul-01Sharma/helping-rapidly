const fs = require('fs');
const content = import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
  selector: 'app-chart-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, NgApexchartsModule],
  template: \\
    <div class="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg overflow-hidden" style="min-height: 500px">
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div>
          <h2 class="text-xl font-semibold text-gray-900 dark:text-white">{{ data.title }}</h2>
          @if (data.subtitle) {
            <p class="text-sm text-gray-500 dark:text-gray-400">{{ data.subtitle }}</p>
          }
        </div>
        <button mat-icon-button (click)="close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>
      <div class="flex-1 p-6 overflow-hidden">
        <apx-chart
          class="w-full h-full block"
          [series]="data.chartOptions.series"
          [chart]="getChartOptions()"
          [xaxis]="data.chartOptions.xaxis"
          [yaxis]="data.chartOptions.yaxis"
          [dataLabels]="data.chartOptions.dataLabels"
          [stroke]="data.chartOptions.stroke"
          [colors]="data.chartOptions.colors"
          [legend]="data.chartOptions.legend"
          [fill]="data.chartOptions.fill"
          [tooltip]="data.chartOptions.tooltip"
          [grid]="data.chartOptions.grid"
          [plotOptions]="data.chartOptions.plotOptions"
          [labels]="data.chartOptions.labels"
          [responsive]="data.chartOptions.responsive"
        ></apx-chart>
      </div>
    </div>
  \\,
  styles: [\\
    :host {
      display: block;
      height: 100%;
    }
  \\]
})
export class ChartDialog {
  dialogRef = inject(MatDialogRef<ChartDialog>);
  data = inject(MAT_DIALOG_DATA);

  getChartOptions() {
    return {
      ...this.data.chartOptions.chart,
      height: '100%',
      type: this.data.chartOptions.chart.type
    };
  }

  close() {
    this.dialogRef.close();
  }
}
;
fs.writeFileSync('src/app/shared/dialogs/chart-dialog/chart-dialog.ts', content);
