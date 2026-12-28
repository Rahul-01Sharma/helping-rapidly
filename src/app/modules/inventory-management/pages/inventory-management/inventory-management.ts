import { matchesStatus } from '../../../../shared/utils/status-filter.util';
import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { SearchBar } from '../../../../shared/components/search-bar/search-bar';
import {
  InventoryService,
  ProductService,
  WarehouseService,
  SupplierService,
  InventoryFilters,
} from '../../../../services/api-services';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { InventoryStock } from '../../../../models/inventory.model';
import { StockDialog } from '../../dialogs/stock-dialog/stock-dialog';
import { ToastService } from '../../../../services/toast.service';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { StatCard } from '../../../../shared/components/stat-card/stat-card';
import { FilterConfig, FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { ViewDialog } from '../../../../shared/dialogs/view-dialog/view-dialog';
import { StatusBadge } from '../../../../shared/components/status-badge/status-badge';
import { getStockStatus } from '../../stock-status';

@Component({
  selector: 'app-inventory-management',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatTooltipModule,
    PageHeader,
      SearchBar, StatCard, FilterPanel, StatusBadge
  ],
  templateUrl: './inventory-management.html',
  styleUrl: './inventory-management.scss',
})
export class InventoryManagement implements OnInit {
  private dialog = inject(MatDialog);
  private toast = inject(ToastService);
  private inventoryService = inject(InventoryService);
  private productService = inject(ProductService);
  private warehouseService = inject(WarehouseService);
  private supplierService = inject(SupplierService);

  readonly stockStatus = getStockStatus;

  // Raw dataset signals
  rawProducts = signal<any[]>([]);
  rawWarehouses = signal<any[]>([]);
  rawSuppliers = signal<any[]>([]);
  rawEnrichedData = signal<any[]>([]);

  activeFilters = signal<Record<string, any>>({});
  hasExternalFilters = computed(() => { return (this.searchQuery() || '') !== ''; });

  isExportingExcel = signal(false);
  isExportingPdf = signal(false);

  // UI state signals
  data = signal<any[]>([]);
  searchQuery = signal('');
  isLoading = signal(false);
  selectedCard = signal<string>('');
  activeSort = signal<Sort | null>(null);

  // Pagination
  pageSize = signal(10);
  pageNumber = signal(1);
  totalCount = signal(0);

  statCards = [
    {
      title: 'Total Items',
      value: 0,
      icon: 'inventory',
      subtitle: 'All inventory units',
      color: 'primary',
    },
    {
      title: 'In Stock',
      value: 0,
      icon: 'check_circle',
      subtitle: 'Qty >= 10 units',
      color: 'success',
    },
    { title: 'Low Stock', value: 0, icon: 'warning', subtitle: 'Qty < 10 units', color: 'warning' },
    { title: 'Out of Stock', value: 0, icon: 'cancel', subtitle: 'Qty = 0 units', color: 'danger' },
  ];

  displayedColumns = [
    'productImage',
    'productName',
    'sku',
    'category',
    'warehouse',
    'quantity',
    'minimumQty',
    'status',
    'updatedDate',
    'actions',
  ];

  // Dynamic dropdown list signals
  categories = computed(() => {
    const cats = this.rawProducts()
      .map((p) => p.serviceCategoryName)
      .filter((c): c is string => !!c);
    return Array.from(new Set(cats)).sort();
  });

  warehousesList = computed(() => this.rawWarehouses());
  suppliersList = computed(() => this.rawSuppliers());

  filterConfig = computed<FilterConfig[]>(() => [
      { key: 'SparePartName', label: 'Product Name', type: 'text' },
      { key: 'SparePartNumber', label: 'SKU / Part Number', type: 'text' },
      { key: 'Quantity', label: 'Quantity', type: 'number' },
      { key: 'ReorderLevel', label: 'Reorder Level', type: 'number' },
    { key: 'category', label: 'Category', type: 'select', multiple: true, options: [
      { label: 'All Categories', value: '' },
      ...this.categories().map(category => ({ label: category, value: category })),
    ] },
    { key: 'warehouseId', label: 'Warehouse', type: 'select', options: [
      { label: 'All Warehouses', value: '' },
      ...this.warehousesList().map(warehouse => ({
        label: warehouse.name || warehouse.warehouseName || 'Unnamed warehouse',
        value: warehouse.id,
      })),
    ] },
    { key: 'supplierId', label: 'Supplier', type: 'select', options: [
      { label: 'All Suppliers', value: '' },
      ...this.suppliersList().map(supplier => ({
        label: supplier.companyName || supplier.name || 'Unnamed supplier',
        value: supplier.id,
      })),
    ] },
    { key: 'status', label: 'Stock Status', type: 'select', multiple: true, options: [
      { label: 'All Statuses', value: '' },
      { label: 'In Stock', value: 'In Stock' },
      { label: 'Low Stock', value: 'Low Stock' },
      { label: 'Out of Stock', value: 'Out of Stock' },
    ] },
    { key: 'fromDate', label: 'Date Added From', type: 'date' },
    { key: 'toDate', label: 'Date Added To', type: 'date' },
  ]);

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(isReset: boolean = false): Promise<void> {
    this.isLoading.set(true);
    try {
      const page = QueryBuilder.create().withPage(1, 100).build();
      const referenceData = Promise.all([
        this.productService.loadAll(page).then(() => this.rawProducts.set(this.productService.items() || [])),
        this.warehouseService.loadAll(page).then(() => this.rawWarehouses.set(this.warehouseService.items() || [])),
        this.supplierService.loadAll(page).then(() => this.rawSuppliers.set(this.supplierService.items() || [])),
      ]);

      // Stock is the primary data. Render it without waiting for optional lookup lists.
      const inventoryRequest = this.inventoryService.loadAll(page);
      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      const completedInTime = await Promise.race([
        inventoryRequest.then(() => true),
        new Promise<boolean>(resolve => {
          timeoutHandle = setTimeout(() => resolve(false), 10000);
        }),
      ]);
      if (timeoutHandle) clearTimeout(timeoutHandle);

      if (!completedInTime) {
        // Release the page overlay, but keep listening so a late response can still render.
        this.isLoading.set(false);
        this.toast.warning('Inventory is taking longer than expected. Data will appear when available.');
        void inventoryRequest.then(() => this.enrichAndDisplay(this.inventoryService.items() || []));
        void Promise.all([inventoryRequest, referenceData]).then(() =>
          this.enrichAndDisplay(this.inventoryService.items() || []),
        );
        return;
      }

      this.enrichAndDisplay(this.inventoryService.items() || []);
      this.isLoading.set(false);

      await referenceData;
      this.enrichAndDisplay(this.inventoryService.items() || []);

      if (isReset) {
        this.showSuccessToast('Filters reset successfully');
      }
    } catch (err) {
      console.error('Failed to load inventory:', err);
      this.showErrorToast('Failed to load inventory data');
    } finally {
      this.isLoading.set(false);
    }
  }

  private enrichAndDisplay(rawStocks: any[]): void {
    this.rawEnrichedData.set(rawStocks.map((stock: any) => {
      const product = this.rawProducts().find(p => p.id === stock.sparePartId);
      const warehouse = this.rawWarehouses().find(w => w.id === stock.warehouseId);
      const supplier = product ? this.rawSuppliers().find(s => s.id === product.supplierId) : null;
      return {
        ...stock,
        productName: stock.sparePartName || product?.name || 'Unknown Product',
        sku: stock.sparePartNumber || product?.partNumber || '-',
        category: product?.serviceCategoryName || 'Unassigned',
        warehouseName: stock.warehouseName || warehouse?.name || 'Unassigned',
        supplierId: stock.supplierId || product?.supplierId,
        supplierName: product?.supplierCompanyName || supplier?.companyName || supplier?.name || '-',
        isActive: product?.isActive,
        minimumQty: stock.reorderLevel ?? 10,
        updatedDate: stock.lastModifiedOn || stock.createdOn || null,
      };
    }));
    this.applyFiltersAndSorting();
  }

  private buildFilters(): InventoryFilters {
    const f = this.activeFilters();
    return {
      stringSearch: this.searchQuery().trim() || undefined,
      SparePartId: f['sparePartId'] ?? undefined,
      ReorderLevel: f['ReorderLevel'] ?? undefined,
      Quantity: f['Quantity'] ?? undefined,
      SparePartNumber: f['SparePartNumber'] ?? undefined,
      SparePartName: f['SparePartName'] ?? undefined,
      StockStatus: f['status'] ?? undefined,
      fromDate: f['fromDate'] ?? undefined,
      toDate: f['toDate'] ?? undefined,
    };
  }

  onExportExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.inventoryService.exportExcel(this.buildFilters()).subscribe({
      next: () => {
        this.isExportingExcel.set(false);
        this.toast.success('Excel exported successfully.');
      },
      error: (err) => {
        console.error('Excel export failed:', err);
        this.isExportingExcel.set(false);
        this.toast.error(err.message || 'Excel export failed.');
      },
    });
  }

  onExportPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.inventoryService.exportPdf(this.buildFilters()).subscribe({
      next: () => {
        this.isExportingPdf.set(false);
        this.toast.success('PDF exported successfully.');
      },
      error: (err) => {
        console.error('PDF export failed:', err);
        this.isExportingPdf.set(false);
        this.toast.error(err.message || 'PDF export failed.');
      },
    });
  }

  applyFiltersAndSorting(): void {
    let items = [...this.rawEnrichedData()];

    // 1. Real-time Search Box Query
    const search = this.searchQuery().trim().toLowerCase();
    if (search) {
      items = items.filter(
        (item) =>
          item.productName.toLowerCase().includes(search) ||
          item.sku.toLowerCase().includes(search) ||
          item.category.toLowerCase().includes(search) ||
          item.supplierName.toLowerCase().includes(search) ||
          item.warehouseName.toLowerCase().includes(search),
      );
    }

    // 2. Summary Card Selection Filter
    const card = this.selectedCard();
    if (card) {
      if (card === 'In Stock') {
        items = items.filter((item) => getStockStatus(item.quantity).label === 'In Stock');
      } else if (card === 'Low Stock') {
        items = items.filter((item) => getStockStatus(item.quantity).label === 'Low Stock');
      } else if (card === 'Out of Stock') {
        items = items.filter((item) => item.quantity <= 0);
      }
    }

    // 3. Form Advanced Filters
    const filters = this.activeFilters();
    if (filters['SparePartName']) {
      const pName = String(filters['SparePartName']).toLowerCase();
      items = items.filter((item) => item.productName.toLowerCase().includes(pName));
    }
    if (filters['SparePartNumber']) {
      const skuVal = String(filters['SparePartNumber']).toLowerCase();
      items = items.filter((item) => item.sku.toLowerCase().includes(skuVal));
    }
    if (filters['sparePartId']) {
      items = items.filter((item) => item.sparePartId === filters['sparePartId']);
    }
    if (filters['Quantity'] !== undefined && filters['Quantity'] !== null) {
      items = items.filter((item) => Number(item.quantity) === Number(filters['Quantity']));
    }
    if (filters['ReorderLevel'] !== undefined && filters['ReorderLevel'] !== null) {
      items = items.filter((item) => Number(item.reorderLevel) === Number(filters['ReorderLevel']));
    }
    if (filters['category']) {
      items = items.filter((item) => matchesStatus(item.category, filters['category']));
    }
    if (filters['warehouseId']) {
      items = items.filter((item) => item.warehouseId === filters['warehouseId']);
    }
    if (filters['supplierId']) {
      items = items.filter((item) => item.supplierId === filters['supplierId']);
    }
    if (filters['status']) {
      items = items.filter((item) => {
        const qty = item.quantity;
        return matchesStatus(getStockStatus(qty).label, filters['status']);
      });
    }
    if (filters['fromDate']) {
      const fromDate = new Date(filters['fromDate']);
      items = items.filter((item) => new Date(item.updatedDate) >= fromDate);
    }
    if (filters['toDate']) {
      const toDate = new Date(filters['toDate']);
      toDate.setHours(23, 59, 59, 999);
      items = items.filter((item) => new Date(item.updatedDate) <= toDate);
    }

    // 4. Recalculate Metric Totals dynamically
    this.updateStockStats(items);

    // 5. Sorting
    const sort = this.activeSort();
    if (sort && sort.active) {
      const isAsc = sort.direction === 'asc';
      items.sort((a, b) => {
        let valA = a[sort.active];
        let valB = b[sort.active];

        if (sort.active === 'warehouse') {
          valA = a.warehouseName;
          valB = b.warehouseName;
        }

        if (valA === undefined || valA === null) return isAsc ? 1 : -1;
        if (valB === undefined || valB === null) return isAsc ? -1 : 1;

        if (typeof valA === 'string') {
          return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else {
          return isAsc ? valA - valB : valB - valA;
        }
      });
    }

    // 6. Set signals for display table
    this.totalCount.set(items.length);
    const startIndex = (this.pageNumber() - 1) * this.pageSize();
    this.data.set(items.slice(startIndex, startIndex + this.pageSize()));
  }

  private updateStockStats(items: any[]): void {
    // Stat 0: Total Items
    this.statCards[0].value = items.length;
    // Stat 1: In Stock (qty >= 10)
    this.statCards[1].value = items.filter((s) => getStockStatus(s.quantity).label === 'In Stock').length;
    // Stat 2: Low Stock (qty > 0 and qty < 10)
    this.statCards[2].value = items.filter((s) => getStockStatus(s.quantity).label === 'Low Stock').length;
    // Stat 3: Out of Stock (qty <= 0)
    this.statCards[3].value = items.filter((s) => s.quantity <= 0).length;
  }

  onStatCardClick(title: string): void {
    if (this.selectedCard() === title) {
      this.selectedCard.set('');
    } else {
      this.selectedCard.set(title);
    }
    this.pageNumber.set(1);
    this.applyFiltersAndSorting();
  }

  onSearch(query: string): void {
    this.searchQuery.set(query);
    this.pageNumber.set(1);
    this.applyFiltersAndSorting();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageNumber.set(event.pageIndex + 1);
    this.applyFiltersAndSorting();
  }

  onSortChange(sort: Sort): void {
    this.activeSort.set(sort);
    this.applyFiltersAndSorting();
  }

  onFilterApply(filters: Record<string, any>): void {
    this.activeFilters.set(filters);
    this.selectedCard.set('');
    this.pageNumber.set(1);
    this.applyFiltersAndSorting();
  }

  onFilterReset(): void { this.onFilterApply({}); }

  resetSelection(): void {
    this.selectedCard.set('');
    this.activeFilters.set({});
    this.searchQuery.set('');

    this.pageNumber.set(1);
    this.applyFiltersAndSorting();
  }

  onAddNew(): void {
    const dialogRef = this.dialog.open(StockDialog, {
      width: '568px',
      maxWidth: '95vw',
      data: {},
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        this.isLoading.set(true);
        try {
          await this.inventoryService.create(result);
          await this.loadData();
          this.showSuccessToast('Stock added successfully');
        } catch (e: any) {
          console.error(e);
          this.showErrorToast(e?.message || 'Failed to add stock');
        } finally {
          this.isLoading.set(false);
        }
      }
    });
  }

  onEdit(item: any): void {
    const dialogRef = this.dialog.open(StockDialog, {
      width: '568px',
      maxWidth: '95vw',
      data: { stock: item },
    });

    dialogRef.afterClosed().subscribe(async (result) => {
      if (result) {
        this.isLoading.set(true);
        try {
          await this.inventoryService.update(item.id, result);
          await this.loadData();
          this.showSuccessToast('Stock updated successfully');
        } catch (e: any) {
          console.error(e);
          this.showErrorToast(e?.message || 'Failed to update stock');
        } finally {
          this.isLoading.set(false);
        }
      }
    });
  }

  onUpdateStock(item: any): void {
    // Direct stock count editing via dialog
    this.onEdit(item);
  }

  async onDelete(item: any): Promise<void> {
    if (confirm(`Are you sure you want to delete this stock?`)) {
      this.isLoading.set(true);
      try {
        await this.inventoryService.delete(item.id);
        await this.loadData();
        this.showSuccessToast('Inventory deleted successfully');
      } catch (e: any) {
        console.error(e);
        this.showErrorToast(e?.message || 'Failed to delete stock');
      } finally {
        this.isLoading.set(false);
      }
    }
  }

  onView(item: any): void {
    this.dialog.open(ViewDialog, {
      width: '720px',
      data: {
        title: 'Stock Details',
        icon: 'inventory_2',
        values: item,
        fields: [
          { label: 'Product', key: 'productName' },
          { label: 'Part Number', key: 'sku' },
          { label: 'Category', key: 'category' },
          { label: 'Warehouse', key: 'warehouseName' },
          { label: 'Supplier', key: 'supplierName' },
          { label: 'Quantity', key: 'quantity' },
          { label: 'Reorder Level', key: 'minimumQty' },
          { label: 'Last Updated', key: 'updatedDate', type: 'date' },
        ],
      },
    });
  }

  // Toaster wrappers
  showSuccessToast(message: string): void {
    this.toast.success(message);
  }

  showErrorToast(message: string): void {
    this.toast.error(message);
  }
}
