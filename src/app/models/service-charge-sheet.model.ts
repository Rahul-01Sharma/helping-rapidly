export interface ServiceChargeRow {
  id?: string;
  description: string;
  serviceCharge: number;
  labourCharge: number;
  isActive: boolean;
}

export interface ServiceChargeSheet {
  id: string;
  title: string;
  isActive: boolean;
  subCategoryId: string;
  subCategoryName?: string;
  serviceChargeSheets: ServiceChargeRow[];
}

export interface SaveServiceChargeSheetRequest {
  id?: string;
  title: string;
  isActive: boolean;
  subCategoryId: string;
  serviceChargeSheets: Omit<ServiceChargeRow, 'id'>[];
}

export interface ServiceChargeSheetFilters {
  search: string;
  subCategoryId: string | null;
  isActive: boolean | null;
  minServiceCharge: number | null;
  maxServiceCharge: number | null;
  fromDate: string | null;
  toDate: string | null;
  pageNumber: number;
  pageSize: number;
}

export interface ServiceChargeSheetPage {
  data: ServiceChargeSheet[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}
