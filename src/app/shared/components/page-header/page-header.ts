import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [MatIconModule, MatButtonModule],
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class PageHeader {
  title = input.required<string>();
  subtitle = input<string>('');
  showAddButton = input<boolean>(false);
  addButtonText = input<string>('Add New');
  addButtonIcon = input<string>('add');
  addButtonClick = output<void>();

  showExportButtons = input<boolean>(false);
  isExportingExcel = input<boolean>(false);
  isExportingPdf = input<boolean>(false);
  exportExcelClick = output<void>();
  exportPdfClick = output<void>();
}
