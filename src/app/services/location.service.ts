import { Injectable, signal } from '@angular/core';
import { Location } from '../models/location.model';

@Injectable({ providedIn: 'root' })
export class LocationService {
  private readonly _locations = signal<Location[]>(this.getMockLocations());
  readonly locations = this._locations.asReadonly();

  getByParent(parentId: string | null): Location[] {
    return this._locations().filter(l => l.parentId === parentId);
  }

  getByLevel(level: string): Location[] {
    return this._locations().filter(l => l.level === level);
  }

  private getMockLocations(): Location[] {
    return [
      { id: '1', name: 'India', level: 'country', parentId: null, code: 'IN', isActive: true },
      { id: '2', name: 'Maharashtra', level: 'state', parentId: '1', code: 'MH', isActive: true },
      { id: '3', name: 'Karnataka', level: 'state', parentId: '1', code: 'KA', isActive: true },
      { id: '4', name: 'Tamil Nadu', level: 'state', parentId: '1', code: 'TN', isActive: true },
      { id: '5', name: 'Delhi', level: 'state', parentId: '1', code: 'DL', isActive: true },
      { id: '6', name: 'Gujarat', level: 'state', parentId: '1', code: 'GJ', isActive: true },
      { id: '7', name: 'Mumbai Region', level: 'region', parentId: '2', code: 'MUM', isActive: true },
      { id: '8', name: 'Pune Region', level: 'region', parentId: '2', code: 'PUN', isActive: true },
      { id: '9', name: 'Bangalore Region', level: 'region', parentId: '3', code: 'BLR', isActive: true },
      { id: '10', name: 'Mumbai District', level: 'district', parentId: '7', code: 'MUM-D', isActive: true },
      { id: '11', name: 'Mumbai Suburban', level: 'district', parentId: '7', code: 'MUM-S', isActive: true },
      { id: '12', name: 'Bangalore Urban', level: 'district', parentId: '9', code: 'BLR-U', isActive: true },
      { id: '13', name: 'Mumbai City', level: 'city', parentId: '10', code: 'MUM-C', isActive: true },
      { id: '14', name: 'Navi Mumbai', level: 'city', parentId: '11', code: 'NVM', isActive: true },
      { id: '15', name: 'Andheri', level: 'area', parentId: '13', code: 'AND', isActive: true },
      { id: '16', name: 'Bandra', level: 'area', parentId: '13', code: 'BAN', isActive: true },
      { id: '17', name: 'Vashi', level: 'area', parentId: '14', code: 'VAS', isActive: true },
    ];
  }
}
