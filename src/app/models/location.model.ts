export interface Location {
  id: string;
  name: string;
  level: 'country' | 'state' | 'region' | 'district' | 'zone' | 'city' | 'area';
  parentId: string | null;
  code: string;
  isActive: boolean;
}

export interface Country extends Location {
  level: 'country';
  isoCode: string;
  currency: string;
}

export interface State extends Location {
  level: 'state';
  countryId: string;
  gstCode: string;
}

export interface Region extends Location {
  level: 'region';
  stateId: string;
}

export interface District extends Location {
  level: 'district';
  regionId: string;
}

export interface Zone extends Location {
  level: 'zone';
  districtId: string;
}

export interface City extends Location {
  level: 'city';
  zoneId: string;
  pincode: string;
}

export interface Area extends Location {
  level: 'area';
  cityId: string;
  pincode: string;
}

export interface LocationHierarchy {
  country: Country | null;
  state: State | null;
  region: Region | null;
  district: District | null;
  zone: Zone | null;
  city: City | null;
  area: Area | null;
}
