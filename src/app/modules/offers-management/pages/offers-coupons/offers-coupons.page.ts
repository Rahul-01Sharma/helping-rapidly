import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTable, TableColumn } from '../../../../shared/tables/data-table/data-table';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { OfferService, OfferStats } from '../../../../services/offer.service';
import { CouponService } from '../../../../services/coupon.service';
import { ToastService } from '../../../../services/toast.service';
import { OfferFormDialog } from '../../dialogs/offer-form-dialog/offer-form-dialog';
import { CouponFormDialog } from '../../dialogs/coupon-form-dialog/coupon-form-dialog';
import { DeleteDialog } from '../../../../shared/dialogs/delete-dialog/delete-dialog';
import { PageEvent } from '@angular/material/paginator';

@Component({
  selector: 'app-offers-coupons-page',
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    DataTable,
    StatCard
  ],
  template: `
    <div class="page-container p-6 flex flex-col gap-6">
      <div class="flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Offers & Coupons</h1>
          <p class="text-gray-500">Manage promotional offers and discount coupons</p>
        </div>
        <div class="flex gap-2">
          <button mat-flat-button color="primary" (click)="openOfferDialog()">
            <mat-icon>add</mat-icon> Add Offer
          </button>
          <button mat-flat-button color="accent" (click)="openCouponDialog()">
            <mat-icon>add</mat-icon> Add Coupon
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <app-stat-card title="Total" [value]="stats()?.totalOffers || stats()?.totalCoupons || 0" icon="local_offer" color="primary"></app-stat-card>
        <app-stat-card title="Active" [value]="stats()?.activeOffers || stats()?.activeCoupons || 0" icon="check_circle" color="success"></app-stat-card>
        <app-stat-card title="Scheduled" [value]="0" icon="schedule" color="warning"></app-stat-card>
        <app-stat-card title="Expired" [value]="0" icon="error_outline" color="danger"></app-stat-card>
      </div>

      <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <mat-tab-group (selectedTabChange)="onTabChange($event)">
          <mat-tab label="Offers">
            <div class="mt-4">
              <app-data-table
                [columns]="columns"
                [data]="offers()"
                [totalItems]="totalOffers()"
                [isLoading]="loadingOffers()"
                [showActions]="true"
                [actions]="['edit', 'toggle_status', 'delete']"
                (pageChange)="onOffersPageChange($event)"
                (editItem)="editOffer($event)"
                (deleteItem)="deleteOffer($event)"
                (customAction)="handleCustomAction($event, 'offer')">
              </app-data-table>
            </div>
          </mat-tab>
          <mat-tab label="Coupons">
            <div class="mt-4">
              <app-data-table
                [columns]="columns"
                [data]="coupons()"
                [totalItems]="totalCoupons()"
                [isLoading]="loadingCoupons()"
                [showActions]="true"
                [actions]="['edit', 'toggle_status', 'delete']"
                (pageChange)="onCouponsPageChange($event)"
                (editItem)="editCoupon($event)"
                (deleteItem)="deleteCoupon($event)"
                (customAction)="handleCustomAction($event, 'coupon')">
              </app-data-table>
            </div>
          </mat-tab>
        </mat-tab-group>
      </div>
    </div>
  `
})
export class OffersCouponsPage implements OnInit {
  dialog = inject(MatDialog);
  offerService = inject(OfferService);
  couponService = inject(CouponService);
  toast = inject(ToastService);

  stats = signal<any | null>(null);
  
  offers = signal<any[]>([]);
  totalOffers = signal(0);
  loadingOffers = signal(false);
  offerPage = 1;
  offerSize = 10;

  coupons = signal<any[]>([]);
  totalCoupons = signal(0);
  loadingCoupons = signal(false);
  couponPage = 1;
  couponSize = 10;

  activeTab: 'offers' | 'coupons' = 'offers';

  columns: TableColumn[] = [
    { columnDef: 'code', header: 'Code', cell: (row: any) => row.code },
    { 
      columnDef: 'discount', 
      header: 'Discount', 
      cell: (row: any) => row.discountType === 'Percentage' ? row.discountValue + '%' : '$' + row.discountValue 
    },
    { columnDef: 'minOrder', header: 'Min Order', cell: (row: any) => row.minimumOrderAmount ? '$' + row.minimumOrderAmount : '-' },
    { columnDef: 'validity', header: 'Validity', cell: (row: any) => new Date(row.startDate).toLocaleDateString() + ' - ' + new Date(row.endDate).toLocaleDateString() },
    { columnDef: 'usage', header: 'Usage', cell: (row: any) => (row.usedCount || 0) + ' / ' + (row.usageLimit || '∞') },
    { columnDef: 'status', header: 'Status', cell: (row: any) => ({ text: row.isActive ? 'Active' : 'Inactive', type: row.isActive ? 'success' : 'neutral' }), isBadge: true }
  ];

  ngOnInit(): void {
    this.loadStats();
    this.loadOffers();
  }

  onTabChange(event: any): void {
    this.activeTab = event.index === 0 ? 'offers' : 'coupons';
    if (this.activeTab === 'offers') {
      this.loadOffers();
      this.loadStats(); // stats for offers
    } else {
      this.loadCoupons();
      this.loadCouponStats(); // stats for coupons
    }
  }

  loadStats(): void {
    this.offerService.getStats().subscribe({
      next: (res) => this.stats.set(res),
      error: (err) => console.error(err)
    });
  }

  loadCouponStats(): void {
    this.couponService.getStats().subscribe({
      next: (res) => this.stats.set(res),
      error: (err) => console.error(err)
    });
  }

  loadOffers(): void {
    this.loadingOffers.set(true);
    this.offerService.getAll(this.offerPage, this.offerSize).subscribe({
      next: (res) => {
        this.offers.set(res.data || []);
        this.totalOffers.set(res.totalCount || 0);
        this.loadingOffers.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load offers');
        this.loadingOffers.set(false);
      }
    });
  }

  loadCoupons(): void {
    this.loadingCoupons.set(true);
    this.couponService.getAll(this.couponPage, this.couponSize).subscribe({
      next: (res) => {
        this.coupons.set(res.data || []);
        this.totalCoupons.set(res.totalCount || 0);
        this.loadingCoupons.set(false);
      },
      error: (err) => {
        this.toast.error('Failed to load coupons');
        this.loadingCoupons.set(false);
      }
    });
  }

  onOffersPageChange(event: PageEvent): void {
    this.offerPage = event.pageIndex + 1;
    this.offerSize = event.pageSize;
    this.loadOffers();
  }

  onCouponsPageChange(event: PageEvent): void {
    this.couponPage = event.pageIndex + 1;
    this.couponSize = event.pageSize;
    this.loadCoupons();
  }

  openOfferDialog(offer?: any): void {
    const dialogRef = this.dialog.open(OfferFormDialog, {
      width: '600px',
      data: { offer }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (offer) {
          this.offerService.update(offer.id, result).subscribe(() => {
            this.toast.success('Offer updated successfully');
            this.loadOffers();
          });
        } else {
          this.offerService.create(result).subscribe(() => {
            this.toast.success('Offer created successfully');
            this.loadOffers();
            this.loadStats();
          });
        }
      }
    });
  }

  openCouponDialog(coupon?: any): void {
    const dialogRef = this.dialog.open(CouponFormDialog, {
      width: '600px',
      data: { coupon }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (coupon) {
          this.couponService.update(coupon.id, result).subscribe(() => {
            this.toast.success('Coupon updated successfully');
            this.loadCoupons();
          });
        } else {
          this.couponService.create(result).subscribe(() => {
            this.toast.success('Coupon created successfully');
            this.loadCoupons();
            this.loadCouponStats();
          });
        }
      }
    });
  }

  editOffer(offer: any): void {
    this.openOfferDialog(offer);
  }

  editCoupon(coupon: any): void {
    this.openCouponDialog(coupon);
  }

  deleteOffer(offer: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      data: {
        title: 'Delete Offer',
        message: 'Are you sure you want to delete this offer?',
        itemName: offer.name
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.offerService.delete(offer.id).subscribe(() => {
          this.toast.success('Offer deleted successfully');
          this.loadOffers();
          this.loadStats();
        });
      }
    });
  }

  deleteCoupon(coupon: any): void {
    const dialogRef = this.dialog.open(DeleteDialog, {
      data: {
        title: 'Delete Coupon',
        message: 'Are you sure you want to delete this coupon?',
        itemName: coupon.name
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.couponService.delete(coupon.id).subscribe(() => {
          this.toast.success('Coupon deleted successfully');
          this.loadCoupons();
          this.loadCouponStats();
        });
      }
    });
  }

  handleCustomAction(event: { action: string, row: any }, type: 'offer' | 'coupon'): void {
    if (event.action === 'toggle_status') {
      const newStatus = !event.row.isActive;
      if (type === 'offer') {
        this.offerService.updateStatus(event.row.id, newStatus).subscribe(() => {
          this.toast.success('Offer status updated');
          this.loadOffers();
          this.loadStats();
        });
      } else {
        this.couponService.updateStatus(event.row.id, newStatus).subscribe(() => {
          this.toast.success('Coupon status updated');
          this.loadCoupons();
          this.loadCouponStats();
        });
      }
    }
  }
}








