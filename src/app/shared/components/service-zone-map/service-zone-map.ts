import {
  Component, OnInit, OnDestroy, AfterViewInit, signal, input, output, inject,
  ElementRef, ViewChild
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import * as L from 'leaflet';
import 'leaflet-draw';

export interface ServiceZone {
  id: string;
  name: string;
  coordinates: [number, number][];
  color: string;
  isActive: boolean;
}

const ZONE_COLORS = ['#1976d2', '#388e3c', '#f57c00', '#d32f2f', '#7b1fa2', '#0097a7', '#5d4037'];

@Component({
  selector: 'app-service-zone-map',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatChipsModule],
  template: `
    <div class="zone-map-container">
      <div class="zone-toolbar">
        <h3>Service Zones</h3>
        <div class="zone-actions">
          <button mat-stroked-button (click)="startDrawing()" [disabled]="isDrawing()">
            <mat-icon>draw</mat-icon> Draw Zone
          </button>
          <button mat-stroked-button (click)="stopDrawing()" *ngIf="isDrawing()">
            <mat-icon>close</mat-icon> Cancel
          </button>
          <button mat-stroked-button (click)="clearAllZones()" *ngIf="zones().length > 0">
            <mat-icon>delete_sweep</mat-icon> Clear All
          </button>
        </div>
      </div>
      <div class="zone-chips" *ngIf="zones().length > 0">
        @for (zone of zones(); track zone.id) {
          <mat-chip [style.borderLeftColor]="zone.color" (click)="focusZone(zone)">
            <span class="zone-dot" [style.background]="zone.color"></span>
            {{ zone.name }}
            <mat-icon matChipRemove (click)="removeZone(zone.id); $event.stopPropagation()">cancel</mat-icon>
          </mat-chip>
        }
      </div>
      <div #mapContainer class="map-container"></div>
    </div>
  `,
  styles: [`
    .zone-map-container { display: flex; flex-direction: column; gap: 12px; }
    .zone-toolbar { display: flex; justify-content: space-between; align-items: center; }
    .zone-actions { display: flex; gap: 8px; }
    .zone-chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .zone-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 4px; }
    .map-container { height: 500px; border-radius: 12px; border: 1px solid rgba(0,0,0,0.12); z-index: 0; }
  `],
})
export class ServiceZoneMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) mapContainer!: ElementRef;

  initialZones = input<ServiceZone[]>([]);
  zonesChanged = output<ServiceZone[]>();

  zones = signal<ServiceZone[]>([]);
  isDrawing = signal(false);

  private map!: L.Map;
  private drawnItems!: L.FeatureGroup;
  private drawControl: any;
  private polygonLayers = new Map<string, L.Polygon>();
  private zoneCounter = 0;

  ngOnInit(): void {
    this.zones.set(this.initialZones());
    this.zoneCounter = this.zones().length;
  }

  ngAfterViewInit(): void {
    this.initMap();
    this.renderExistingZones();
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }

  private initMap(): void {
    this.map = L.map(this.mapContainer.nativeElement, {
      center: [20.5937, 78.9629], // Center of India
      zoom: 5,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(this.map);

    this.drawnItems = new L.FeatureGroup();
    this.map.addLayer(this.drawnItems);

    this.map.on(L.Draw.Event.CREATED, (event: any) => {
      const layer = event.layer;
      this.drawnItems.addLayer(layer);
      const latlngs = layer.getLatLngs()[0].map((ll: any) => [ll.lat, ll.lng] as [number, number]);

      this.zoneCounter++;
      const colorIdx = (this.zoneCounter - 1) % ZONE_COLORS.length;
      const zone: ServiceZone = {
        id: crypto.randomUUID(),
        name: `Zone ${this.zoneCounter}`,
        coordinates: latlngs,
        color: ZONE_COLORS[colorIdx],
        isActive: true,
      };

      // Style the polygon
      layer.setStyle({ color: zone.color, weight: 2, fillOpacity: 0.2 });
      layer.bindPopup(`<b>${zone.name}</b><br>${latlngs.length} vertices`);
      this.polygonLayers.set(zone.id, layer);

      this.zones.update(z => [...z, zone]);
      this.zonesChanged.emit(this.zones());
      this.isDrawing.set(false);
    });

    this.map.on(L.Draw.Event.DRAWSTOP, () => {
      this.isDrawing.set(false);
    });
  }

  private renderExistingZones(): void {
    for (const zone of this.zones()) {
      if (zone.coordinates.length >= 3) {
        const latLngs = zone.coordinates.map(c => L.latLng(c[0], c[1]));
        const polygon = L.polygon(latLngs, {
          color: zone.color,
          weight: 2,
          fillOpacity: 0.2,
        }).addTo(this.drawnItems);
        polygon.bindPopup(`<b>${zone.name}</b><br>${zone.coordinates.length} vertices`);
        this.polygonLayers.set(zone.id, polygon);
      }
    }
  }

  startDrawing(): void {
    this.isDrawing.set(true);
    const polygonDrawer = new (L as any).Draw.Polygon(this.map, {
      allowIntersection: false,
      showArea: true,
      shapeOptions: { color: '#1976d2', weight: 2 },
    });
    polygonDrawer.enable();
  }

  stopDrawing(): void {
    this.isDrawing.set(false);
    // Stop any active drawing
    this.map.fire(L.Draw.Event.DRAWSTOP);
  }

  removeZone(id: string): void {
    const layer = this.polygonLayers.get(id);
    if (layer) {
      this.drawnItems.removeLayer(layer);
      this.polygonLayers.delete(id);
    }
    this.zones.update(z => z.filter(zone => zone.id !== id));
    this.zonesChanged.emit(this.zones());
  }

  clearAllZones(): void {
    this.drawnItems.clearLayers();
    this.polygonLayers.clear();
    this.zones.set([]);
    this.zonesChanged.emit([]);
  }

  focusZone(zone: ServiceZone): void {
    const layer = this.polygonLayers.get(zone.id);
    if (layer) {
      this.map.fitBounds(layer.getBounds(), { padding: [50, 50] });
      layer.openPopup();
    }
  }
}
