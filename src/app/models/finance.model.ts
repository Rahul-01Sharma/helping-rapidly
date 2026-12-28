import { PaymentStatus } from '../core/enums/app.enums';
import { Location } from './location.model';

export interface Transaction {
  id: string;
  transactionNumber: string;
  type: 'income' | 'expense' | 'refund' | 'adjustment';
  category: string;
  subCategory?: string;
  amount: number;
  tax: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  reference?: string;
  description: string;
  bookingId?: string;
  customerId?: string;
  customerName?: string;
  workerId?: string;
  workerName?: string;
  locationId: string;
  location?: Location;
  transactionDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  bookingId: string;
  customerId: string;
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  dueDate: Date;
  paidAt?: Date;
  locationId: string;
  location?: Location;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PayrollRecord {
  id: string;
  workerId: string;
  workerName: string;
  period: string;
  basicPay: number;
  overtime: number;
  bonus: number;
  deductions: number;
  netPay: number;
  status: 'pending' | 'processed' | 'paid' | 'failed';
  paymentMethod: string;
  paymentDate?: Date;
  locationId: string;
  location?: Location;
  createdAt: Date;
  updatedAt: Date;
}
