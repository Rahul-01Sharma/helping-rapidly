/**
 * Service Zone Pricing domain model and related interfaces.
 */

export interface ServiceZonePricing {
  id: string;
  serviceZoneId: string;
  serviceId: string;
  startingPrice: number;
  visitCharge?: number;
  emergencyCharge?: number;
  nightCharge?: number;
  minimumOrderAmount?: number;
  isActive: boolean;
  serviceZone?: any;
  service?: any;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateServiceZonePricingRequest {
  serviceZoneId: string;
  serviceId: string;
  startingPrice: number;
  visitCharge?: number;
  emergencyCharge?: number;
  nightCharge?: number;
  minimumOrderAmount?: number;
  isActive: boolean;
}

export interface UpdateServiceZonePricingRequest {
  id: string;
  serviceZoneId: string;
  serviceId: string;
  startingPrice: number;
  visitCharge?: number;
  emergencyCharge?: number;
  nightCharge?: number;
  minimumOrderAmount?: number;
  isActive: boolean;
}
