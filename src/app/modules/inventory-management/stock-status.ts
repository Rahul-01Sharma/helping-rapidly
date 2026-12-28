import { StatusType } from '../../shared/components/status-badge/status-badge';

/** Quantity at or above this is "In Stock"; below it (and above 0) is "Low Stock". */
export const LOW_STOCK_THRESHOLD = 10;

export interface StockStatus {
  label: 'In Stock' | 'Low Stock' | 'Out of Stock';
  type: StatusType;
  icon: string;
}

export function getStockStatus(quantity: number | null | undefined): StockStatus {
  const qty = Number(quantity) || 0;
  if (qty >= LOW_STOCK_THRESHOLD) return { label: 'In Stock', type: 'success', icon: 'check_circle' };
  if (qty > 0) return { label: 'Low Stock', type: 'warning', icon: 'warning' };
  return { label: 'Out of Stock', type: 'danger', icon: 'cancel' };
}
