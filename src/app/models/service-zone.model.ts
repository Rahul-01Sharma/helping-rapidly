/**
 * Service Zone domain model and related interfaces.
 */

export enum ServiceZoneType {
  Country = 0,
  Region = 1,
  State = 2,
  District = 3,
  City = 4,
  Area = 5,
  CustomPolygon = 6,
}

export const SERVICE_ZONE_TYPE_LABELS: Record<ServiceZoneType, string> = {
  [ServiceZoneType.Country]: 'Country',
  [ServiceZoneType.Region]: 'Region',
  [ServiceZoneType.State]: 'State',
  [ServiceZoneType.District]: 'District',
  [ServiceZoneType.City]: 'City',
  [ServiceZoneType.Area]: 'Area',
  [ServiceZoneType.CustomPolygon]: 'Custom Polygon',
};

export interface ServiceZoneCoordinate {
  serviceZoneId?: string;
  sequenceNo: number;
  latitude: number;
  longitude: number;
}

export interface ServiceZone {
  id: string;
  name: string;
  code?: string;
  zoneType: ServiceZoneType;
  slug?: string;
  parentServiceZoneId?: string;
  owningClusterId?: string;
  owningClusterName?: string;
  isServiceable: boolean;
  isActive: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
  radiusInKm?: number;
  minLatitude?: number;
  maxLatitude?: number;
  minLongitude?: number;
  maxLongitude?: number;
  parentServiceZone?: ServiceZone;
  childServiceZones?: ServiceZone[];
  coordinates: ServiceZoneCoordinate[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateServiceZoneRequest {
  name: string;
  code?: string;
  zoneType: ServiceZoneType;
  parentServiceZoneId?: string;
  owningClusterId?: string;
  isServiceable: boolean;
  isActive: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
  radiusInKm?: number;
  minLatitude?: number;
  maxLatitude?: number;
  minLongitude?: number;
  maxLongitude?: number;
  coordinates: ServiceZoneCoordinate[];
}

export interface UpdateServiceZoneRequest {
  id: string;
  name: string;
  code?: string;
  zoneType: ServiceZoneType;
  parentServiceZoneId?: string;
  owningClusterId?: string;
  isServiceable: boolean;
  isActive: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
  radiusInKm?: number;
  minLatitude?: number;
  maxLatitude?: number;
  minLongitude?: number;
  maxLongitude?: number;
  coordinates: ServiceZoneCoordinate[];
}
