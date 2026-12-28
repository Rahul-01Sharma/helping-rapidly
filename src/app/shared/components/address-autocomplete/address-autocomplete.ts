import {
  Component, AfterViewInit, output, input,
  ElementRef, ViewChild, inject, OnDestroy
} from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { GoogleMapsService, GeocodeResult } from '../../../services/google-maps.service';

@Component({
  selector: 'app-address-autocomplete',
  standalone: true,
  imports: [MatFormFieldModule, MatInputModule, MatIconModule],
  template: `
    <mat-form-field appearance="outline" class="address-field">
      <mat-label>{{ label() }}</mat-label>
      <input matInput #addressInput
             [placeholder]="placeholder()"
             (input)="onInput($event)" />
      <mat-icon matSuffix>location_on</mat-icon>
    </mat-form-field>
  `,
  styles: [`
    .address-field { width: 100%; }
  `],
})
export class AddressAutocompleteComponent implements AfterViewInit, OnDestroy {
  private mapsService = inject(GoogleMapsService);

  @ViewChild('addressInput', { static: true }) addressInput!: ElementRef<HTMLInputElement>;

  label = input('Address');
  placeholder = input('Start typing an address...');

  addressSelected = output<GeocodeResult>();
  addressCleared = output<void>();

  private autocomplete: any = null;

  ngAfterViewInit(): void {
    this.initAutocomplete();
  }

  ngOnDestroy(): void {
    if (this.autocomplete && (window as any).google?.maps?.event) {
      (window as any).google.maps.event.clearInstanceListeners(this.autocomplete);
    }
  }

  private async initAutocomplete(): Promise<void> {
    try {
      this.autocomplete = await this.mapsService.initAutocomplete(this.addressInput.nativeElement);
      if (this.autocomplete) {
        this.autocomplete.addListener('place_changed', () => {
          const place = this.autocomplete.getPlace();
          if (place?.geometry?.location) {
            const result: GeocodeResult = {
              lat: place.geometry.location.lat(),
              lng: place.geometry.location.lng(),
              formattedAddress: place.formatted_address || this.addressInput.nativeElement.value,
              placeId: place.place_id,
              components: this.extractFromPlaceResult(place),
            };
            this.addressSelected.emit(result);
          }
        });
      }
    } catch {
      // Google Maps API not loaded or failed - graceful degradation
      console.warn('Google Places Autocomplete not available');
    }
  }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!value) {
      this.addressCleared.emit();
    }
  }

  private extractFromPlaceResult(place: any): GeocodeResult['components'] {
    const result: GeocodeResult['components'] = {};
    if (place.address_components) {
      for (const comp of place.address_components) {
        const types: string[] = comp.types;
        if (types.includes('street_number') || types.includes('route')) {
          result.street = (result.street || '') + ' ' + comp.long_name;
        }
        if (types.includes('locality')) result.city = comp.long_name;
        if (types.includes('administrative_area_level_1')) result.state = comp.long_name;
        if (types.includes('administrative_area_level_2')) result.district = comp.long_name;
        if (types.includes('postal_code')) result.postalCode = comp.long_name;
        if (types.includes('country')) result.country = comp.long_name;
      }
    }
    return result;
  }
}
