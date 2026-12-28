import type { Customer, Worker } from './user.model';
import type { Location } from './location.model';
import { BookingStatus, PaymentStatus } from '../core/enums/app.enums';

export interface Booking {
  id: string;
  bookingNumber: string;
  customerId: string;
  customerName?: string;
  customer?: Customer;
  workerId?: string;
  workerName?: string;
  worker?: Worker;
  serviceType: string;
  serviceCategory: string;
  status: BookingStatus;
  scheduledDate: Date;
  scheduledTime: string;
  estimatedDuration: number;
  actualDuration?: number;
  locationId: string;
  location?: Location;
  address: string;
  latitude?: number;
  longitude?: number;
  amount: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: string;
  notes?: string;
  images?: string[];
  rating?: number;
  review?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
}

export interface BookingApiDto {
  id: string;
  customerId: string;
  serviceId: string;
  addressId: string;
  serviceZoneId: string;
  clusterId: string;
  assignedWorkerId?: string;
  bookingType: number;
  scheduledAt: string;
  status: number;
  totalAmount: number;
  paymentStatus: number;
  createdAt: string;
  updatedAt: string;
}

export interface ExportBookingExcelParams {
  fromDate?: string;
  toDate?: string;
  search?: string;
  scheduledFromDate?: string;
  scheduledToDate?: string;
  bookingType?: number;
  status?: number;
  paymentStatus?: number;
  customerId?: string;
  serviceId?: string;
  addressId?: string;
  serviceZoneId?: string;
  clusterId?: string;
  assignedWorkerId?: string;
  membershipId?: string;
  amcId?: string;
}
