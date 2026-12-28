import { Injectable, signal } from '@angular/core';
import { Customer } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly _customers = signal<Customer[]>(this.getMockCustomers());
  readonly customers = this._customers.asReadonly();

  private getMockCustomers(): Customer[] {
    return [
      { id: '1', name: 'Ananya Gupta', email: 'ananya@email.com', phone: '+91 9812345678', address: '12, MG Road, Mumbai', locationId: '1', totalBookings: 24, totalSpent: 185000, outstandingAmount: 5000, loyaltyPoints: 2400, isActive: true, source: 'website', tags: ['premium', 'amc'], createdAt: new Date(), updatedAt: new Date() },
      { id: '2', name: 'Rohit Verma', email: 'rohit@email.com', phone: '+91 9823456789', address: '45, Brigade Road, Bangalore', locationId: '2', totalBookings: 12, totalSpent: 92000, outstandingAmount: 0, loyaltyPoints: 1200, isActive: true, source: 'referral', tags: ['regular'], createdAt: new Date(), updatedAt: new Date() },
      { id: '3', name: 'Kavitha Iyer', email: 'kavitha@email.com', phone: '+91 9834567890', address: '78, Anna Nagar, Chennai', locationId: '3', totalBookings: 8, totalSpent: 67000, outstandingAmount: 3200, loyaltyPoints: 800, isActive: true, source: 'google_ads', tags: ['new'], createdAt: new Date(), updatedAt: new Date() },
      { id: '4', name: 'Deepak Chauhan', email: 'deepak@email.com', phone: '+91 9845678901', address: '23, Connaught Place, Delhi', locationId: '4', totalBookings: 35, totalSpent: 345000, outstandingAmount: 12000, loyaltyPoints: 3500, isActive: true, source: 'direct', tags: ['premium', 'amc', 'vip'], createdAt: new Date(), updatedAt: new Date() },
      { id: '5', name: 'Priti Desai', email: 'priti@email.com', phone: '+91 9856789012', address: '56, CG Road, Ahmedabad', locationId: '5', totalBookings: 5, totalSpent: 42000, outstandingAmount: 0, loyaltyPoints: 500, isActive: true, source: 'social_media', tags: ['regular'], createdAt: new Date(), updatedAt: new Date() },
    ];
  }
}
