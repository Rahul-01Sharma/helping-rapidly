import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface GeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
  placeId?: string;
  components?: {
    street?: string;
    city?: string;
    state?: string;
    district?: string;
    postalCode?: string;
    country?: string;
  };
}

@Injectable({ providedIn: 'root' })
export class GoogleMapsService {
  private mapsLoaded = false;
  private loadPromise: Promise<void> | null = null;

  async loadMapsApi(): Promise<void> {
    if (this.mapsLoaded) return;
    if (this.loadPromise) return this.loadPromise;

    const apiKey = environment.googleMapsApiKey;
    if (!apiKey) {
      console.warn('Google Maps API key not configured. Set it in environment.googleMapsApiKey');
      return;
    }

    this.loadPromise = new Promise<void>((resolve, reject) => {
      if ((window as any).google?.maps) {
        this.mapsLoaded = true;
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?v=3.64&key=${apiKey}&libraries=places,drawing,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        this.mapsLoaded = true;
        resolve();
      };
      script.onerror = () => {
        this.loadPromise = null;
        reject(new Error('Failed to load Google Maps API'));
      };
      document.head.appendChild(script);
    });

    return this.loadPromise;
  }

  /**
   * Initialize Places Autocomplete on an input element
   */
  async initAutocomplete(
    inputElement: HTMLInputElement,
    options?: any
  ): Promise<any> {
    await this.loadMapsApi();
    if (!(window as any).google?.maps?.places) return null;

    const autocomplete = new (window as any).google.maps.places.Autocomplete(inputElement, {
      types: ['geocode'],
      componentRestrictions: { country: 'in' },
      ...options,
    });

    return autocomplete;
  }

  /**
   * Geocode an address string to coordinates
   */
  async geocode(address: string): Promise<GeocodeResult | null> {
    await this.loadMapsApi();
    if (!(window as any).google?.maps) return null;

    return new Promise((resolve) => {
      const geocoder = new (window as any).google.maps.Geocoder();
      geocoder.geocode({ address }, (results: any, status: string) => {
        if (status === 'OK' && results && results.length > 0) {
          const result = results[0];
          const location = result.geometry.location;
          resolve({
            lat: location.lat(),
            lng: location.lng(),
            formattedAddress: result.formatted_address,
            placeId: result.place_id,
            components: this.extractAddressComponents(result.address_components),
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  /**
   * Reverse geocode coordinates to an address
   */
  async reverseGeocode(lat: number, lng: number): Promise<GeocodeResult | null> {
    await this.loadMapsApi();
    if (!(window as any).google?.maps) return null;

    return new Promise((resolve) => {
      const geocoder = new (window as any).google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results: any, status: string) => {
        if (status === 'OK' && results && results.length > 0) {
          const result = results[0];
          resolve({
            lat,
            lng,
            formattedAddress: result.formatted_address,
            placeId: result.place_id,
            components: this.extractAddressComponents(result.address_components),
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  private extractAddressComponents(components: any[]): GeocodeResult['components'] {
    const result: GeocodeResult['components'] = {};
    for (const comp of components) {
      const types = comp.types;
      if (types.includes('street_number') || types.includes('route')) {
        result.street = (result.street || '') + ' ' + comp.long_name;
      }
      if (types.includes('locality')) result.city = comp.long_name;
      if (types.includes('administrative_area_level_1')) result.state = comp.long_name;
      if (types.includes('administrative_area_level_2')) result.district = comp.long_name;
      if (types.includes('postal_code')) result.postalCode = comp.long_name;
      if (types.includes('country')) result.country = comp.long_name;
    }
    return result;
  }
}
