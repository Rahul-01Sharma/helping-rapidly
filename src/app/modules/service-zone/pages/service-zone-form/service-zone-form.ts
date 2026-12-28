import { RecordOverview, PreviewField } from '../../../../shared/dialogs/record-overview';
import {
  Component,
  OnInit,
  OnDestroy,
  signal,
  inject,
  ViewChild,
  ElementRef,
  AfterViewInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatOptionModule } from '@angular/material/core';
import { ServiceZoneApiService } from '../../../../services/api-services';
import { ClusterService } from '../../../../services/cluster.service';
import { GoogleMapsService } from '../../../../services/google-maps.service';
import {
  SERVICE_ZONE_TYPE_LABELS,
  ServiceZoneType,
  ServiceZoneCoordinate,
} from '../../../../models/service-zone.model';
import { ToastService } from '../../../../services/toast.service';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ConfirmDialog } from '../../../../shared/dialogs/confirm-dialog/confirm-dialog';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

declare const google: any;

@Component({
  selector: 'app-service-zone-form',
  standalone: true,
  imports: [MultiselectTools, RecordOverview,
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatOptionModule,
  ],
  templateUrl: './service-zone-form.html',
  styleUrl: './service-zone-form.scss',
})
export class ServiceZoneFormPage implements OnInit, AfterViewInit, OnDestroy {
  readonly previewFields: PreviewField[] = [
    { key: 'parentName', label: 'Parent service zone' }, { key: 'clusterName', label: 'Owning cluster' },
    { key: 'code', label: 'Code' }, { key: 'slug', label: 'Slug' }, { key: 'typeName', label: 'Zone type' }, { key: 'isServiceable', label: 'Serviceable' }
  ];
  get previewValues(): Record<string, any> {
    const value = this.zoneForm.getRawValue();
    return { ...value, parentName: value.parentServiceZoneId ? this.parentZones().find(p => p.id === value.parentServiceZoneId)?.name || 'Not available' : 'Root zone', clusterName: this.clusters().find(c => c.id === value.owningClusterId)?.name || 'Not available', typeName: this.zoneTypes.find(t => t.value === value.zoneType)?.label || 'Not available' };
  }
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private zoneService = inject(ServiceZoneApiService);
  private clusterService = inject(ClusterService);
  // private toastService = inject(ToastService);
  private mapsService = inject(GoogleMapsService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);
  private originalOwningClusterId: string | null = null;

  @ViewChild('map', { static: false }) mapElement!: ElementRef;
  @ViewChild('search', { static: false }) searchElement!: ElementRef;

  zoneForm!: FormGroup;
  isEditMode = false;
  isReadOnly = false;
  zoneId: string | null = null;
  zoneTypes = Object.entries(SERVICE_ZONE_TYPE_LABELS).map(([value, label]) => ({
    value: Number(value),
    label,
  }));
  parentZones = signal<any[]>([]);
  clusters = signal<any[]>([]);

  // Maps properties
  private map: any;
  private drawingManager: any;
  private currentPolygon: any;
  private mapMarker: any; // Used for circle or point center markers
  private currentCircle: any; // Used if circle drawing is implemented later
  private childZoneSearchMarker: any; // Approximate marker from child zone name geocoding
  private isInitializing = true; // Suppresses name-based geocoding while form is being populated programmatically

  // Coordinates table list
  polygonCoordinates = signal<ServiceZoneCoordinate[]>([]);
  isLoading = signal(false);
  /** Shown above the map after a searched location gets its default 10 km boundary. */
  boundaryHint = signal('');

  ngOnInit(): void {
    this.initForm();
    this.loadParentZones();
    this.loadClusters();
    this.route.params.subscribe((params) => {
      if (params['id']) {
        this.isEditMode = true;
        this.zoneId = params['id'];
      }
    });
    this.route.queryParams.subscribe((params) => {
      if (params['readonly'] === 'true') {
        this.isReadOnly = true;
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      await this.mapsService.loadMapsApi();
      this.initMap();
      if (this.isEditMode) {
        await this.loadZoneDetails();
      }
      this.setupPlacesAutocomplete();

      if (this.isReadOnly) {
        this.zoneForm.disable();
      }
    } catch (e: any) {
      console.error('Failed to load Google Maps API dynamically:', e);
      this.toast.error(e.message || 'Error: Failed to load Google Maps API.');
    } finally {
      // Allow name-based auto-geocoding only after the form's initial values have settled
      this.isInitializing = false;
    }
  }

  ngOnDestroy(): void {
    this.clearMapObjects();
  }

  private initForm(): void {
    this.zoneForm = this.fb.group({
      name: ['', Validators.required],
      code: [''],
      slug: [{ value: '', disabled: true }],
      zoneType: [ServiceZoneType.City, Validators.required],
      parentServiceZoneId: [null],
      owningClusterId: [null],
      isServiceable: [true],
      isActive: [true],
      radiusInKm: [null],
      centerLatitude: [null],
      centerLongitude: [null],
      minLatitude: [null],
      maxLatitude: [null],
      minLongitude: [null],
      maxLongitude: [null],
    });

    // Auto-generate slug from name
    this.zoneForm.get('name')?.valueChanges.subscribe((name) => {
      if (name) {
        const slug = name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim();
        this.zoneForm.get('slug')?.setValue(slug, { emitEvent: false });
      }
    });

    // Listen to changes to Parent Service Zone to adjust layout and zoneType
    this.zoneForm.get('parentServiceZoneId')?.valueChanges.subscribe((parentId) => {
      this.handleParentZoneChange(parentId);
    });

    // While typing a Child Zone Name, debounce and geocode it (scoped to the parent zone)
    // to help the admin locate the area. Purely a map-navigation aid — does not affect
    // the saved boundary, which still requires a manually drawn polygon.
    this.zoneForm
      .get('name')
      ?.valueChanges.pipe(debounceTime(600), distinctUntilChanged())
      .subscribe((name) => this.handleChildZoneNameChange(name));
  }

  private handleParentZoneChange(parentId: any, isInitialLoad = false): void {
    if (parentId) {
      if (!isInitialLoad) {
        this.zoneForm
          .get('zoneType')
          ?.setValue(ServiceZoneType.CustomPolygon, { emitEvent: false });
      }

      // If map is initialized, force resize and refresh view
      setTimeout(() => {
        if (this.map) {
          google.maps.event.trigger(this.map, 'resize');

          if (this.polygonCoordinates().length > 0) {
            this.renderPolygonOnMap(this.polygonCoordinates());
          } else {
            // Find parent zone details (e.g. if parent is Delhi, center map there)
            const parent = this.parentZones().find((z) => z.id === parentId);
            if (parent && parent.name) {
              this.geocodeAndCenterMap(parent.name);
            } else {
              const defaultCenter = { lat: 19.076, lng: 72.8777 };
              this.map.setCenter(defaultCenter);
              this.map.setZoom(12);
            }
          }
        }
      }, 100);
    } else {
      if (!isInitialLoad) {
        // It's a parent zone, clear coordinates
        this.clearMapObjects();
        this.polygonCoordinates.set([]);
        this.zoneForm.patchValue(
          {
            zoneType: ServiceZoneType.City, // Default type for parent
            radiusInKm: null,
            centerLatitude: null,
            centerLongitude: null,
            minLatitude: null,
            maxLatitude: null,
            minLongitude: null,
            maxLongitude: null,
          },
          { emitEvent: false },
        );
      }
    }
  }

  private geocodeAndCenterMap(address: string): void {
    if (typeof google === 'undefined' || !google.maps || !google.maps.Geocoder) return;
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ address: address }, (results: any, status: any) => {
      if (status === 'OK' && results[0] && results[0].geometry) {
        const loc = results[0].geometry.location;
        this.map.setCenter(loc);
        this.map.setZoom(11);
      }
    });
  }

  private handleChildZoneNameChange(name: string | null): void {
    if (this.isInitializing || this.isReadOnly || !this.map) return;

    const parentId = this.zoneForm.get('parentServiceZoneId')?.value;
    if (!parentId || !name?.trim()) return;

    // Scope the search to the selected parent zone, e.g. "South Delhi, Delhi, India"
    const parent = this.parentZones().find((z) => z.id === parentId);
    const query = parent?.name ? `${name.trim()}, ${parent.name}, India` : `${name.trim()}, India`;
    this.geocodeChildZoneName(query);
  }

  private async geocodeChildZoneName(query: string): Promise<void> {
    const result = await this.mapsService.geocode(query);
    if (result) {
      const position = { lat: result.lat, lng: result.lng };
      this.map.setCenter(position);
      this.map.setZoom(13);
      this.showChildZoneSearchMarker(position);
    } else {
      this.toast.warning(
        `Couldn't find "${query}" on the map. Pan/zoom manually and draw the boundary.`,
      );
    }
  }

  private showChildZoneSearchMarker(position: { lat: number; lng: number }): void {
    if (this.childZoneSearchMarker) {
      this.childZoneSearchMarker.setPosition(position);
    } else {
      this.childZoneSearchMarker = new google.maps.Marker({
        position,
        map: this.map,
        title: 'Approximate location — draw the boundary to confirm the zone',
      });
    }
  }

  async loadParentZones(): Promise<void> {
    try {
      const list = await this.zoneService.getDropdown();
      // Don't list the current zone as a potential parent to avoid cycles
      this.parentZones.set(list?.filter((x: any) => x.id !== this.zoneId) || []);
    } catch (e) {
      console.error(e);
    }
  }

  async loadClusters(): Promise<void> {
    try {
      const response = await new Promise<any>((resolve, reject) =>
        this.clusterService.getAll().subscribe({ next: resolve, error: reject }),
      );
      const clusters = response?.data?.data ?? response?.data ?? [];
      this.clusters.set(clusters.filter((cluster: any) =>
        cluster.isActive !== false && cluster.clusterType === 2 && (cluster.childCount ?? cluster.children?.length ?? 0) === 0,
      ));
    } catch (error) {
      console.error('Failed to load clusters:', error);
      this.clusters.set([]);
    }
  }

  private initMap(): void {
    // Default center at Mumbai, India
    const defaultCenter = { lat: 19.076, lng: 72.8777 };
    this.map = new google.maps.Map(this.mapElement.nativeElement, {
      center: defaultCenter,
      zoom: 12,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      mapTypeControl: true,
      zoomControl: true,
      streetViewControl: false,
    });

    if (typeof google === 'undefined' || !google.maps || !google.maps.drawing) {
      console.error(
        'Google Maps Drawing Library is not loaded! Please verify the API key and query parameters.',
      );
      this.toast.error(
        'Google Maps Drawing Library is not loaded. Drawing tools will be disabled.',
      );
      return;
    }

    this.drawingManager = new google.maps.drawing.DrawingManager({
      drawingMode: null,
      drawingControl: !this.isReadOnly,
      drawingControlOptions: {
        position: google.maps.ControlPosition.TOP_CENTER,
        drawingModes: [google.maps.drawing.OverlayType.POLYGON],
      },
      polygonOptions: {
        fillColor: '#1976d2',
        fillOpacity: 0.35,
        strokeWeight: 2,
        strokeColor: '#1976d2',
        clickable: true,
        editable: !this.isReadOnly,
        draggable: !this.isReadOnly,
        zIndex: 1,
      },
    });
    this.drawingManager.setMap(this.map);

    google.maps.event.addListener(this.drawingManager, 'overlaycomplete', (event: any) => {
      if (event.type === google.maps.drawing.OverlayType.POLYGON) {
        this.clearExistingDrawing();
        this.currentPolygon = event.overlay;
        this.drawingManager.setDrawingMode(null); // Return to navigation mode
        this.updateCoordinatesFromPolygon();

        // Listen for vertex changes when editing/dragging
        const paths = this.currentPolygon.getPaths();
        paths.forEach((path: any) => {
          google.maps.event.addListener(path, 'insert_at', () =>
            this.updateCoordinatesFromPolygon(),
          );
          google.maps.event.addListener(path, 'remove_at', () =>
            this.updateCoordinatesFromPolygon(),
          );
          google.maps.event.addListener(path, 'set_at', () => this.updateCoordinatesFromPolygon());
        });
      }
    });
  }

  private setupPlacesAutocomplete(): void {
    const autocomplete = new google.maps.places.Autocomplete(this.searchElement.nativeElement, {
      // Omit types to support both geocode and establishment/landmark results without throwing InvalidValueError
      componentRestrictions: { country: 'in' },
    });

    autocomplete.bindTo('bounds', this.map);
    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (!place.geometry || !place.geometry.location) {
        // Enter was pressed without picking a suggestion: geocode the typed text instead.
        this.searchTypedLocation();
        return;
      }

      if (place.geometry.viewport) {
        this.map.fitBounds(place.geometry.viewport);
      } else {
        this.map.setCenter(place.geometry.location);
        this.map.setZoom(15);
      }

      this.applyDefaultBoundary(
        place.geometry.location.lat(),
        place.geometry.location.lng(),
        place.name || place.formatted_address || 'the selected location',
      );
    });
  }

  /**
   * Geocodes free text from the search box, e.g. "Rawatpur (uttar-paschim)".
   * Tries the text as typed, then with the bracketed part as a locality, then without it,
   * each scoped to the selected parent zone first.
   */
  async searchTypedLocation(): Promise<void> {
    const text = (this.searchElement?.nativeElement.value ?? '').trim();
    if (!text || !this.map) return;

    const inner = text.match(/\(([^)]*)\)/)?.[1]?.replace(/[-_]/g, ' ').trim();
    const base = text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    const parentId = this.zoneForm.get('parentServiceZoneId')?.value;
    const parentName = this.parentZones().find((z) => z.id === parentId)?.name;

    const names = [text, inner ? `${base}, ${inner}` : null, base].filter(
      (n, i, all): n is string => !!n && all.indexOf(n) === i,
    );
    const scopes = parentName ? [`${parentName}, India`, 'India'] : ['India'];
    const queries = scopes.flatMap((scope) => names.map((name) => `${name}, ${scope}`));

    for (const query of queries) {
      const result = await this.mapsService.geocode(query);
      if (result) {
        await this.applyDefaultBoundary(result.lat, result.lng, text);
        return;
      }
    }

    this.toast.warning(`Couldn't find "${text}" on the map. Try a nearby landmark or pan/zoom manually.`);
  }

  /**
   * After a location is searched, draws the backend's default 10 km boundary around it as an
   * editable polygon. Asks first if it would replace a boundary that already exists.
   */
  private async applyDefaultBoundary(lat: number, lng: number, placeName: string): Promise<void> {
    if (this.isReadOnly || !this.zoneForm.get('parentServiceZoneId')?.value) return;

    if (this.polygonCoordinates().length > 0) {
      const replace = await firstValueFrom(
        this.dialog
          .open(ConfirmDialog, {
            data: {
              title: 'Replace boundary?',
              message: `Replace the current boundary with a 10 km area around ${placeName}?`,
              confirmText: 'Replace',
              icon: 'my_location',
            },
          })
          .afterClosed(),
      );
      if (!replace) return;
    }

    try {
      const boundary = await this.zoneService.getDefaultBoundary(lat, lng);
      if (!boundary?.coordinates?.length) throw new Error('No boundary was returned.');

      this.clearMapObjects();
      this.drawingManager?.setDrawingMode(null);
      this.renderPolygonOnMap(boundary.coordinates);
      this.updateCoordinatesFromPolygon();
      this.boundaryHint.set(
        `${boundary.radiusInKm} km area around ${placeName}. Drag the points to adjust the boundary.`,
      );
    } catch (e: any) {
      this.map.setCenter({ lat, lng });
      this.map.setZoom(13);
      this.showChildZoneSearchMarker({ lat, lng });
      this.toast.error(e?.message || 'Could not create the 10 km boundary. Draw it manually.');
    }
  }

  private updateCoordinatesFromPolygon(): void {
    if (!this.currentPolygon) return;
    const vertices = this.currentPolygon.getPath();
    const coordinates: ServiceZoneCoordinate[] = [];

    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;
    let sumLat = 0;
    let sumLng = 0;

    for (let i = 0; i < vertices.getLength(); i++) {
      const xy = vertices.getAt(i);
      const lat = xy.lat();
      const lng = xy.lng();
      coordinates.push({
        sequenceNo: i + 1,
        latitude: lat,
        longitude: lng,
      });

      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      sumLat += lat;
      sumLng += lng;
    }

    this.polygonCoordinates.set(coordinates);

    // Auto-calculate bounds and center
    if (coordinates.length >= 3) {
      this.zoneForm.patchValue({
        minLatitude: minLat,
        maxLatitude: maxLat,
        minLongitude: minLng,
        maxLongitude: maxLng,
        centerLatitude: sumLat / coordinates.length,
        centerLongitude: sumLng / coordinates.length,
      });
    }
  }

  async loadZoneDetails(): Promise<void> {
    this.isLoading.set(true);
    try {
      const zone = await this.zoneService.loadById(this.zoneId!);
      if (zone) {
        this.originalOwningClusterId = zone.owningClusterId ?? null;
        this.zoneForm.patchValue({
          name: zone.name,
          code: zone.code,
          slug: zone.slug || zone.name.toLowerCase().replace(/\s+/g, '-'),
          zoneType: zone.zoneType,
          parentServiceZoneId: zone.parentServiceZoneId,
          owningClusterId: zone.owningClusterId,
          isServiceable: zone.isServiceable,
          isActive: zone.isActive,
          radiusInKm: zone.radiusInKm,
          centerLatitude: zone.centerLatitude,
          centerLongitude: zone.centerLongitude,
          minLatitude: zone.minLatitude,
          maxLatitude: zone.maxLatitude,
          minLongitude: zone.minLongitude,
          maxLongitude: zone.maxLongitude,
        }, { emitEvent: false });

        // Load parent zone layout changes
        this.handleParentZoneChange(zone.parentServiceZoneId, true);

        // Load polygon bounds
        if (zone.parentServiceZoneId && zone.coordinates && zone.coordinates.length > 0) {
          this.polygonCoordinates.set(zone.coordinates);
          this.renderPolygonOnMap(zone.coordinates);
        }
      }
    } catch (e: any) {
      this.toast.error(e.message || 'Error loading details');
    } finally {
      this.isLoading.set(false);
    }
  }

  private renderPolygonOnMap(coords: ServiceZoneCoordinate[]): void {
    this.clearExistingDrawing();
    const sortedCoords = [...coords].sort((a, b) => a.sequenceNo - b.sequenceNo);
    const googleCoords = sortedCoords.map((c) => ({ lat: c.latitude, lng: c.longitude }));

    this.currentPolygon = new google.maps.Polygon({
      paths: googleCoords,
      fillColor: '#1976d2',
      fillOpacity: 0.35,
      strokeWeight: 2,
      strokeColor: '#1976d2',
      clickable: true,
      editable: !this.isReadOnly,
      draggable: !this.isReadOnly,
      zIndex: 1,
    });

    this.currentPolygon.setMap(this.map);

    // Fit map bounds to the loaded polygon
    const bounds = new google.maps.LatLngBounds();
    googleCoords.forEach((pt) => bounds.extend(pt));
    this.map.fitBounds(bounds);

    // Listen to changes
    google.maps.event.addListener(this.currentPolygon, 'dragend', () => this.updateCoordinatesFromPolygon());
    const paths = this.currentPolygon.getPaths();
    paths.forEach((path: any) => {
      google.maps.event.addListener(path, 'insert_at', () => this.updateCoordinatesFromPolygon());
      google.maps.event.addListener(path, 'remove_at', () => this.updateCoordinatesFromPolygon());
      google.maps.event.addListener(path, 'set_at', () => this.updateCoordinatesFromPolygon());
    });
  }

  private clearExistingDrawing(): void {
    if (this.currentPolygon) {
      this.currentPolygon.setMap(null);
      this.currentPolygon = null;
    }
  }

  private clearMapObjects(): void {
    this.clearExistingDrawing();
    if (this.mapMarker) {
      this.mapMarker.setMap(null);
      this.mapMarker = null;
    }
    if (this.childZoneSearchMarker) {
      this.childZoneSearchMarker.setMap(null);
      this.childZoneSearchMarker = null;
    }
  }

  // Google Drawing Action Tools
  startDrawing(): void {
    if (!this.drawingManager) {
      this.toast.info('Drawing Manager is not available.');
      return;
    }
    this.clearMapObjects();
    this.polygonCoordinates.set([]);
    this.boundaryHint.set('');
    this.drawingManager.setDrawingMode(google.maps.drawing.OverlayType.POLYGON);
  }

  clearPolygon(): void {
    this.clearMapObjects();
    this.polygonCoordinates.set([]);
    this.boundaryHint.set('');
    this.zoneForm.patchValue({
      minLatitude: null,
      maxLatitude: null,
      minLongitude: null,
      maxLongitude: null,
      centerLatitude: null,
      centerLongitude: null,
    });
  }

  toggleEditMode(editable: boolean): void {
    if (this.currentPolygon) {
      this.currentPolygon.setEditable(editable);
      this.currentPolygon.setDraggable(editable);
    }
  }

  undoLastPoint(): void {
    if (this.currentPolygon) {
      const path = this.currentPolygon.getPath();
      if (path.getLength() > 0) {
        path.removeAt(path.getLength() - 1);
        this.updateCoordinatesFromPolygon();
      }
    }
  }

  deleteVertex(index: number): void {
    if (this.currentPolygon) {
      const path = this.currentPolygon.getPath();
      if (path.getLength() > index) {
        path.removeAt(index);
        this.updateCoordinatesFromPolygon();
      }
    }
  }

  async onSave(): Promise<void> {
    // if (this.polygonCoordinates().length < 3) {
    //   this.toast.warning(
    //     'Child service zones require at least 3 polygon coordinates. Draw one on the map.',
    //   );
    //   return;
    // }
    if (this.zoneForm.invalid) return;

    this.isLoading.set(true);
    const formVal = this.zoneForm.getRawValue();

    // Map parentServiceZoneId properly
    if (formVal.parentServiceZoneId === '') {
      formVal.parentServiceZoneId = null;
    }

    const isChildZone = formVal.parentServiceZoneId != null;
    const coords = this.polygonCoordinates();

    // Child zones must have at least 3 polygon coordinates
    if (isChildZone && coords.length < 3) {
      this.toast.error('Search a location to create its 10 km zone, or draw the boundary on the map.');
      this.isLoading.set(false);
      return;
    }

    const payload = {
      ...formVal,
      coordinates: isChildZone ? coords : [],
    };

    try {
      if (this.isEditMode) {
        const targetClusterId = payload.owningClusterId;
        const transfer = !!targetClusterId && targetClusterId !== this.originalOwningClusterId;
        if (transfer) {
          const source = this.clusters().find((cluster) => cluster.id === this.originalOwningClusterId)?.name || 'the current cluster';
          const target = this.clusters().find((cluster) => cluster.id === targetClusterId)?.name || 'the selected cluster';
          const confirmed = await firstValueFrom(this.dialog.open(ConfirmDialog, {
            data: {
              title: 'Transfer service zone',
              message: `Transfer "${payload.name}" from ${source} to ${target}? New bookings will belong to the target cluster; historical bookings keep their existing cluster.`,
              confirmText: 'Transfer zone',
              icon: 'swap_horiz',
            },
          }).afterClosed());
          if (!confirmed) return;
        }
        await this.zoneService.update(this.zoneId!, {
          ...payload,
          owningClusterId: transfer ? this.originalOwningClusterId : targetClusterId,
          id: this.zoneId!,
        });
        if (transfer) {
          await firstValueFrom(this.clusterService.transferServiceZone(targetClusterId, this.zoneId!));
        }
        this.toast.success('Service zone updated successfully.');
      } else {
        await this.zoneService.create(payload);
        this.toast.success('Service zone created successfully.');
      }
      this.router.navigate(['/service-zones']);
    } catch (e: any) {
      this.toast.error(e.message || 'Failed to save zone.');
    } finally {
      this.isLoading.set(false);
    }
  }

  onCancel(): void {
    this.router.navigate(['/service-zones']);
  }
}
