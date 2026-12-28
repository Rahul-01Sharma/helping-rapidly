import { LeadStatus, LeadSource, ComplaintStatus, ComplaintPriority } from '../core/enums/app.enums';
import { Location } from './location.model';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  company?: string;
  source: LeadSource;
  status: LeadStatus;
  estimatedValue: number;
  serviceInterest: string[];
  locationId: string;
  location?: Location;
  assignedTo?: string;
  notes: string;
  tags: string[];
  followUpDate?: Date;
  lastContactedAt?: Date;
  convertedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Complaint {
  id: string;
  complaintNumber: string;
  customerId: string;
  customerName: string;
  bookingId?: string;
  bookingNumber?: string;
  workerId?: string;
  workerName?: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  category: string;
  subCategory?: string;
  locationId: string;
  location?: Location;
  assignedTo?: string;
  resolution?: string;
  images?: string[];
  resolvedAt?: Date;
  escalatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface DispatchJob {
  id: string;
  bookingId: string;
  bookingNumber: string;
  workerId?: string;
  workerName?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'assigned' | 'en_route' | 'in_progress' | 'completed' | 'failed';
  scheduledDate: Date;
  estimatedArrival?: Date;
  actualArrival?: Date;
  location: { lat: number; lng: number; address: string };
  aiScore?: number;
  aiReasoning?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ServiceItem {
  id: string;
  serviceTypeId: string;
  serviceTypeName?: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  durationMinutes: number;
  isTimeBased?: boolean;
  warrantyDays: number;
  requiresInspection: boolean;
  isInstantBookable: boolean;
  isEmergencyAvailable: boolean;
  displayOrder: number;
  isActive: boolean;
  basePrice: number;
  minimumPrice: number;
  maximumPrice: number;
  isBiddable: boolean;
}

export interface CreateServiceRequest {
  serviceTypeId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  image?: File;
  durationMinutes: number;
  warrantyDays: number;
  requiresInspection: boolean;
  isInstantBookable: boolean;
  isEmergencyAvailable: boolean;
  displayOrder: number;
  isActive: boolean;
  basePrice: number;
  minimumPrice: number;
  maximumPrice: number;
  isBiddable: boolean;
}

export interface UpdateServiceRequest {
  id?: string;
  serviceTypeId: string;
  name: string;
  slug: string;
  description: string;
  imageUrl?: string;
  image?: File;
  durationMinutes: number;
  warrantyDays: number;
  requiresInspection: boolean;
  isInstantBookable: boolean;
  isEmergencyAvailable: boolean;
  displayOrder: number;
  isActive: boolean;
  basePrice: number;
  minimumPrice: number;
  maximumPrice: number;
  isBiddable: boolean;
}
