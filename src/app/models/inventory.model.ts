import { InventoryStatus, AMCStatus, PaymentStatus } from '../core/enums/app.enums';
import { Location } from './location.model';

export interface Supplier {
  id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  address: string;
  locationId: string;
  location?: Location;
  gstNumber: string;
  panNumber: string;
  contactPerson: string;
  contactPhone: string;
  rating: number;
  totalOrders: number;
  pendingOrders: number;
  paymentTerms: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: string;
  locationId: string;
  location?: Location;
  capacity: number;
  currentStock: number;
  managerId: string;
  managerName?: string;
  phone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  subCategory?: string;
  description?: string;
  unit: string;
  unitPrice: number;
  costPrice: number;
  currentStock: number;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  status: InventoryStatus;
  warehouseId: string;
  warehouse?: Warehouse;
  supplierId: string;
  supplier?: Supplier;
  locationId: string;
  location?: Location;
  images?: string[];
  lastRestockedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AMCContract {
  id: string;
  contractNumber: string;
  customerId: string;
  customerName: string;
  planType: 'basic' | 'standard' | 'premium' | 'enterprise';
  status: AMCStatus;
  startDate: Date;
  endDate: Date;
  amount: number;
  renewalAmount: number;
  services: string[];
  visitsIncluded: number;
  visitsUsed: number;
  locationId: string;
  location?: Location;
  paymentStatus: PaymentStatus;
  autoRenewal: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  name: string;
  partNumber: string;
  qrCode?: string;
  serviceCategoryId: string;
  serviceCategoryName?: string;
  unitPrice: number;
  unitOfMeasure: string;
  isActive: boolean;
  supplierId?: string;
  supplierCompanyName?: string;
  createdBy?: string;
  createdOn?: string;
  lastModifiedBy?: string;
  lastModifiedOn?: string;
}

export interface InventoryStock {
  id: string;
  warehouseId?: string | null;
  warehouseName?: string;
  sparePartId: string;
  sparePartName?: string;
  sparePartNumber?: string;
  quantity: number;
  reorderLevel: number;
  lastAuditedOn?: string;
  createdBy?: string;
  createdOn?: string;
  lastModifiedBy?: string;
  lastModifiedOn?: string;
}
