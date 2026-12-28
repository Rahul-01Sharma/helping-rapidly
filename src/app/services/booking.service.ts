import { Injectable, signal } from '@angular/core';
import { Booking } from '../models/booking.model';
import { BookingStatus, PaymentStatus } from '../core/enums/app.enums';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly _bookings = signal<Booking[]>(this.getMockBookings());
  readonly bookings = this._bookings.asReadonly();

  private getMockBookings(): Booking[] {
    return [
      { id: '1', bookingNumber: 'BK-2025-0001', customerId: '1', customerName: 'Ananya Gupta', workerId: '1', workerName: 'Suresh Kumar', serviceType: 'Plumbing', serviceCategory: 'home_repair', status: BookingStatus.IN_PROGRESS, scheduledDate: new Date(), scheduledTime: '10:00 AM', estimatedDuration: 120, locationId: '1', address: '12, MG Road, Mumbai', amount: 1500, discount: 150, tax: 135, totalAmount: 1485, paymentStatus: PaymentStatus.PENDING, notes: 'Leaking kitchen faucet', createdAt: new Date(), updatedAt: new Date() },
      { id: '2', bookingNumber: 'BK-2025-0002', customerId: '2', customerName: 'Rohit Verma', workerId: '2', workerName: 'Mahesh Yadav', serviceType: 'Carpentry', serviceCategory: 'home_improvement', status: BookingStatus.ASSIGNED, scheduledDate: new Date(), scheduledTime: '02:00 PM', estimatedDuration: 180, locationId: '2', address: '45, Brigade Road, Bangalore', amount: 3500, discount: 0, tax: 315, totalAmount: 3815, paymentStatus: PaymentStatus.PENDING, createdAt: new Date(), updatedAt: new Date() },
      { id: '3', bookingNumber: 'BK-2025-0003', customerId: '4', customerName: 'Deepak Chauhan', serviceType: 'Electrical', serviceCategory: 'appliance_repair', status: BookingStatus.PENDING, scheduledDate: new Date(Date.now() + 86400000), scheduledTime: '11:00 AM', estimatedDuration: 90, locationId: '4', address: '23, Connaught Place, Delhi', amount: 1200, discount: 120, tax: 108, totalAmount: 1188, paymentStatus: PaymentStatus.PENDING, createdAt: new Date(), updatedAt: new Date() },
      { id: '4', bookingNumber: 'BK-2025-0004', customerId: '3', customerName: 'Kavitha Iyer', workerId: '5', workerName: 'Anil Reddy', serviceType: 'Pest Control', serviceCategory: 'pest_control', status: BookingStatus.COMPLETED, scheduledDate: new Date(Date.now() - 86400000), scheduledTime: '09:00 AM', estimatedDuration: 60, actualDuration: 55, locationId: '3', address: '78, Anna Nagar, Chennai', amount: 2000, discount: 200, tax: 180, totalAmount: 1980, paymentStatus: PaymentStatus.COMPLETED, paymentMethod: 'upi', rating: 5, review: 'Excellent service!', createdAt: new Date(), updatedAt: new Date(), completedAt: new Date() },
      { id: '5', bookingNumber: 'BK-2025-0005', customerId: '5', customerName: 'Priti Desai', serviceType: 'AC Service', serviceCategory: 'appliance_repair', status: BookingStatus.CONFIRMED, scheduledDate: new Date(Date.now() + 172800000), scheduledTime: '03:00 PM', estimatedDuration: 120, locationId: '5', address: '56, CG Road, Ahmedabad', amount: 1800, discount: 0, tax: 162, totalAmount: 1962, paymentStatus: PaymentStatus.PENDING, createdAt: new Date(), updatedAt: new Date() },
    ];
  }
}
