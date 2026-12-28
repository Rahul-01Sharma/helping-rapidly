import { Component, input, output, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { LocationService } from '../../../services/location.service';
import { Location } from '../../../models/location.model';
import { MultiselectTools } from '../multiselect-tools';

@Component({
  selector: 'app-location-selector',
  standalone: true,
  imports: [MultiselectTools, MatFormFieldModule, MatSelectModule, MatIconModule],
  templateUrl: './location-selector.html',
  styleUrl: './location-selector.scss',
})
export class LocationSelector {
  private locationService = inject(LocationService);

  showCountry = input<boolean>(true);
  showState = input<boolean>(true);
  showRegion = input<boolean>(false);
  showDistrict = input<boolean>(true);
  showCity = input<boolean>(true);
  showArea = input<boolean>(false);
  locationChange = output<LocationHierarchy>();

  countries = this.locationService.getByLevel('country');
  states: Location[] = [];
  regions: Location[] = [];
  districts: Location[] = [];
  cities: Location[] = [];
  areas: Location[] = [];

  selectedCountry: string | null = null;
  selectedState: string | null = null;
  selectedRegion: string | null = null;
  selectedDistrict: string | null = null;
  selectedCity: string | null = null;
  selectedArea: string | null = null;

  onCountryChange(countryId: string): void {
    this.selectedCountry = countryId;
    this.states = this.locationService.getByParent(countryId);
    this.regions = [];
    this.districts = [];
    this.cities = [];
    this.areas = [];
    this.selectedState = null;
    this.selectedRegion = null;
    this.selectedDistrict = null;
    this.selectedCity = null;
    this.selectedArea = null;
    this.emitChange();
  }

  onStateChange(stateId: string): void {
    this.selectedState = stateId;
    this.regions = this.locationService.getByParent(stateId);
    this.districts = this.locationService.getByParent(null).filter(() => false);
    this.cities = [];
    this.areas = [];
    this.selectedRegion = null;
    this.selectedDistrict = null;
    this.selectedCity = null;
    this.selectedArea = null;
    this.emitChange();
  }

  onRegionChange(regionId: string): void {
    this.selectedRegion = regionId;
    this.districts = this.locationService.getByParent(regionId);
    this.cities = [];
    this.areas = [];
    this.selectedDistrict = null;
    this.selectedCity = null;
    this.selectedArea = null;
    this.emitChange();
  }

  onDistrictChange(districtId: string): void {
    this.selectedDistrict = districtId;
    this.cities = this.locationService.getByParent(districtId);
    this.areas = [];
    this.selectedCity = null;
    this.selectedArea = null;
    this.emitChange();
  }

  onCityChange(cityId: string): void {
    this.selectedCity = cityId;
    this.areas = this.locationService.getByParent(cityId);
    this.selectedArea = null;
    this.emitChange();
  }

  onAreaChange(areaId: string): void {
    this.selectedArea = areaId;
    this.emitChange();
  }

  private emitChange(): void {
    this.locationChange.emit({
      country: this.selectedCountry ? { id: this.selectedCountry, name: '', level: 'country', parentId: null, code: '', isActive: true } : null,
      state: this.selectedState ? { id: this.selectedState, name: '', level: 'state', parentId: this.selectedCountry, code: '', isActive: true } : null,
      region: this.selectedRegion ? { id: this.selectedRegion, name: '', level: 'region', parentId: this.selectedState, code: '', isActive: true } : null,
      district: this.selectedDistrict ? { id: this.selectedDistrict, name: '', level: 'district', parentId: this.selectedRegion, code: '', isActive: true } : null,
      zone: null,
      city: this.selectedCity ? { id: this.selectedCity, name: '', level: 'city', parentId: this.selectedDistrict, code: '', isActive: true } : null,
      area: this.selectedArea ? { id: this.selectedArea, name: '', level: 'area', parentId: this.selectedCity, code: '', isActive: true } : null,
    });
  }
}

interface LocationHierarchy {
  country: Location | null;
  state: Location | null;
  region: Location | null;
  district: Location | null;
  zone: Location | null;
  city: Location | null;
  area: Location | null;
}
