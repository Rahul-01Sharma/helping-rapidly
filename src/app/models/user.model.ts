import { UserRole, BookingStatus, WorkerStatus, PaymentStatus } from '../core/enums/app.enums';
import { Location } from './location.model';

export interface User {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone: string;
  avatar?: string;
  isActive: boolean;
  locationId: string;
  location?: Location;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  address: string;
  locationId: string;
  location?: Location;
  gstNumber?: string;
  panNumber?: string;
  totalBookings: number;
  totalSpent: number;
  outstandingAmount: number;
  loyaltyPoints: number;
  isActive: boolean;
  source: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Worker {
  id: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  profileImage?: string;
  status: WorkerStatus;
  skills: string[];
  categories: string[];
  rating: number;
  totalJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  onTimeRate: number;
  locationId: string;
  location?: Location;
  currentLocation?: { lat: number; lng: number };
  bankAccount?: string;
  ifscCode?: string;
  panNumber?: string;
  aadhaarNumber?: string;
  documents: WorkerDocument[];
  isActive: boolean;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkerDocument {
  id: string;
  type: 'aadhaar' | 'pan' | 'bank_proof' | 'address_proof' | 'photo' | 'certificate';
  url: string;
  verifiedAt?: Date;
  isVerified: boolean;
}

export type { Booking } from './booking.model';
