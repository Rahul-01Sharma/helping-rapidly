import { ToastService } from '../../../../services/toast.service';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { Component, input, signal, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { ServiceZonePricingApiService } from '../../../../services/api-services';
import { ServiceZoneDialog } from '../../dialogs/service-zone-dialog/service-zone-dialog';
import { StatusColorUtil } from '../../../../shared/utils/status-color.util';

@Component({
  selector: 'app-service-zones-tab',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, DataTable],
  template: `
    <div class="tab-header">
      <h3 class="tab-title">Service Zones & Pricing</h3>
      <button mat-raised-button color="primary" (click)="onAddZone()">
        <mat-icon>add</mat-icon> Add Zone Pricing
      </button>
    </div>

    <app-data-table 
      [data]="data()" 
      [columns]="columns"
      [totalItems]="data().length"
      [isLoading]="isLoading()"
      [actions]="['edit', 'delete']"
      (editItem)="onEditZone($event)"
      (deleteItem)="onDeleteZone($event)">
    </app-data-table>
  `,
  styles: [`
    .tab-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .tab-title {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0;
    }
  `]
})
export class ServiceZonesTabComponent implements OnInit {
  private toast = inject(ToastService);
  serviceId = input.required<string>();
  private pricingService = inject(ServiceZonePricingApiService);
  private dialog = inject(MatDialog);

  isLoading = signal(false);
  data = signal<any[]>([]);

  columns: TableColumn[] = [
    { columnDef: 'serviceZoneName', header: 'Zone Name', cell: (r: any) => r.serviceZoneName || 'N/A' },
    { columnDef: 'startingPrice', header: 'Starting Price', cell: (r: any) => `₹${r.startingPrice}` },
    { columnDef: 'visitCharge', header: 'Visit Charge', cell: (r: any) => r.visitCharge !== null ? `₹${r.visitCharge}` : '—' },
    { columnDef: 'emergencyCharge', header: 'Emergency Charge', cell: (r: any) => r.emergencyCharge !== null ? `₹${r.emergencyCharge}` : '—' },
    { columnDef: 'isActive', header: 'Status', isBadge: true, cell: (r: any) => StatusColorUtil.getBadge(r.isActive ? 'Active' : 'Inactive') },
  ];

  ngOnInit(): void {
    this.loadZones();
  }

  async loadZones(): Promise<void> {
    this.isLoading.set(true);
    try {
      const query = {
        pageSize: 100,
        pageNumber: 1,
        serviceId: this.serviceId()
      };
      await this.pricingService.loadAll(query);
      this.data.set(this.pricingService.items() as any[]);
    } catch (err: any) {
      console.error('Failed to load zones', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  onAddZone(): void {
    const dialogRef = this.dialog.open(ServiceZoneDialog, {
      width: '500px',
      data: { serviceId: this.serviceId() }
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.pricingService.create(result);
          this.loadZones();
        } catch (err: any) {
          this.toast.error(err.message || 'Error');
        }
      }
    });
  }

  onEditZone(row: any): void {
    const dialogRef = this.dialog.open(ServiceZoneDialog, {
      width: '500px',
      data: { serviceId: this.serviceId(), zone: row }
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        try {
          await this.pricingService.update(row.id, { ...result, id: row.id });
          this.loadZones();
        } catch (err: any) {
          this.toast.error(err.message || 'Error');
        }
      }
    });
  }

  async onDeleteZone(row: any): Promise<void> {
    const dialogRef = this.dialog.open(DeleteDialog, {
      width: '400px',
      data: {
        title: 'Deactivate Zone',
        message: `Deactivate this zone pricing?`,
        itemName: ``
      }
    });

    dialogRef.afterClosed().subscribe(async (confirmed) => {
      if (confirmed) {
      try {
        await this.pricingService.update(row.id, { ...row, isActive: false });
        this.loadZones();
      } catch (err: any) {
        this.toast.error(err.message || 'Error');
      }
    }
    });
  }
}
