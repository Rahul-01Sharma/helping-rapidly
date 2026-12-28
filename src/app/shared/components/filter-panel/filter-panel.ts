import { MultiselectTools } from '../multiselect-tools';
import { Component, input, output, effect, signal, computed, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';

export interface FilterConfig {
  key: string;
  label: string;
    type: 'text' | 'number' | 'select' | 'date' | 'date-range';
  multiple?: boolean;
  options?: { label: string; value: any }[];
}

export function isBinaryStatus(filter: FilterConfig): boolean {
  const options = (filter.options ?? []).filter(o => o.value !== '' && o.value != null);
  return filter.type === 'select' && options.length === 2 &&
    options.some(o => o.label.toLowerCase() === 'active') &&
    options.some(o => ['inactive', 'deactive'].includes(o.label.toLowerCase()));
}

export function isToggleFilter(filter: FilterConfig): boolean {
  const options = (filter.options ?? []).filter(o => o.value !== '' && o.value != null);
  return isBinaryStatus(filter) || (filter.type === 'select' && options.length === 2 && (
    (options.some(o => o.label.toLowerCase() === 'yes') && options.some(o => o.label.toLowerCase() === 'no')) ||
    (options.some(o => o.value === true) && options.some(o => o.value === false))));
}

export function positiveToggleOption(filter: FilterConfig) {
  return filter.options!.find(o => ['active', 'yes'].includes(o.label.toLowerCase()) || o.value === true)!;
}

export function isMultiStatus(filter: FilterConfig): boolean {
  return filter.multiple ?? (filter.type === 'select' && /status/i.test(filter.key) &&
    !isToggleFilter(filter) && (filter.options ?? []).filter(o => o.value !== '' && o.value != null).length >= 2);
}

@Component({
  selector: 'app-filter-panel',
  host: { '[style.display]': "hasFilters() ? 'block' : 'none'" },
  standalone: true,
  imports: [MultiselectTools,
    MatIconModule, MatButtonModule, MatChipsModule,
    MatFormFieldModule, MatSelectModule, MatDatepickerModule, MatNativeDateModule, MatInputModule, FormsModule,
  ],
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.scss',
})
export class FilterPanel {
  config = input<FilterConfig[]>([]);
  panelConfig = computed(() => this.config().filter(f => !isToggleFilter(f)));
  additionalFilters = computed(() => this.config().filter(f => isToggleFilter(f) && !isBinaryStatus(f)));
  hasFilters = computed(() => this.panelConfig().length > 0 || this.additionalFilters().length > 0);
  additionalOptions = computed(() => this.additionalFilters().map(filter => ({
    id: filter.key, key: filter.key, label: filter.label,
    value: positiveToggleOption(filter).value,
    negativeValue: filter.options!.find(option => option.value !== '' && option.value != null && option !== positiveToggleOption(filter))!.value,
  })));

  additionalSelection(): string[] {
    return this.additionalOptions().filter(option =>
      String(this.pendingFilters[option.key]) === String(option.value)
    ).map(option => option.id);
  }

  onAdditionalChange(selected: string[]): void {
    for (const option of this.additionalOptions()) {
      if (selected.includes(option.id)) this.pendingFilters[option.key] = option.value;
      else delete this.pendingFilters[option.key];
    }
    this.apply.emit({ ...this.pendingFilters });
  }

  isMultiple = isMultiStatus;

  selectValue(filter: FilterConfig): any {
    const value = this.pendingFilters[filter.key];
    if (!isMultiStatus(filter)) return value;
    const values = Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
    return values.map(v => filter.options?.find(o => String(o.value) === String(v))?.value ?? v);
  }

  selectOptions(filter: FilterConfig) {
    return (filter.options ?? []).filter(o => !isMultiStatus(filter) || (o.value !== '' && o.value != null));
  }

  activeFilters = input<Record<string, any>>({});
  // Accepted for compatibility with pages that bind [hasExternalFilters]; not used by this panel.
  hasExternalFilters = input<boolean>(false);

  apply = output<Record<string, any>>();
  reset = output<void>();
  filterRemove = output<{ key: string }>();

  pendingFilters: Record<string, any> = {};
  isExpanded = signal(false);
  private readonly dialog = inject(MatDialog);
  private readonly overlay = inject(Overlay);

  /** Number shown in the "Filters (n)" button: only user-facing filters count. */
  activeCount(): number {
    return this.getActiveFilterEntries().length;
  }

  /** All applied-filter chips are shown; the chip row scrolls sideways when there are too many to fit. */
  visibleEntries() { return this.getActiveFilterEntries(); }

  /** Opens the shared Filters dialog and emits `apply` when the user confirms. */
  async openFilters(event?: Event): Promise<void> {
    // IMPORTANT: read the button position BEFORE any await (event.currentTarget is null afterwards).
    const clicked = event?.currentTarget as HTMLElement | null;
    const btn = (clicked?.closest('.filter-bar')?.querySelector('.filter-btn') as HTMLElement | null) ?? clicked;
    const rect = btn?.getBoundingClientRect();

    // lazy import avoids a circular dependency (filter-modal imports helpers from this file)
    const { FilterModalComponent } = await import('../filter-modal/filter-modal');

    // Anchor the popup directly below the Filters button, right-aligned with it.
    const panelWidth = Math.min(520, window.innerWidth - 16);
    const position = rect
      ? {
          top: `${rect.bottom + 8}px`,
          left: `${Math.max(8, Math.min(rect.right - panelWidth, window.innerWidth - panelWidth - 8))}px`,
        }
      : { top: '120px' };

    this.dialog
      .open(FilterModalComponent, {
        width: `${panelWidth}px`,
        maxWidth: '95vw',
        maxHeight: '80vh',
        autoFocus: false,
        position,
        panelClass: 'filter-dropdown-panel',
        backdropClass: 'filter-dropdown-backdrop',
        scrollStrategy: this.overlay.scrollStrategies.block(),
        data: { config: this.config(), activeFilters: { ...this.pendingFilters } },
      })
      .afterClosed()
      .subscribe((result?: Record<string, any>) => {
        if (result) this.applyFromDialog(result);
      });
  }

  private applyFromDialog(result: Record<string, any>): void {
    const shown = new Set([...this.panelConfig(), ...this.additionalFilters()].map(f => f.key));
    // Keep values the dialog does not show (e.g. the Active/Inactive switch in the search bar)
    const kept = Object.fromEntries(Object.entries(this.pendingFilters).filter(([k]) => !shown.has(k)));
    const next: Record<string, any> = { ...kept };
    for (const [k, v] of Object.entries(result)) {
      if (!shown.has(k)) continue;
      const value = Array.isArray(v) ? (v.length === 1 ? v[0] : v.length ? v : undefined) : v;
      if (value !== '' && value != null) next[k] = value;
    }
    this.pendingFilters = next;
    this.apply.emit({ ...next });
  }

  // Keys that are NOT user-facing filters (pagination/sorting metadata)
  private readonly META_KEYS = new Set(['page', 'size', 'sortBy', 'sortDirection']);

  constructor() {
    effect(() => {
      const all = this.activeFilters();
      const filterOnly: Record<string, any> = {};
      for (const [k, v] of Object.entries(all)) {
        if (!this.META_KEYS.has(k) && v !== '' && v != null) {
          filterOnly[k] = v;
        }
      }
      this.pendingFilters = filterOnly;
    });
  }

  toggle(): void {
    this.isExpanded.set(!this.isExpanded());
  }

  onFilterChange(key: string, value: any): void {
    if (Array.isArray(value)) value = value.length === 1 ? value[0] : value.length ? value : undefined;
    if (value === '' || value === null || value === undefined) {
      delete this.pendingFilters[key];
    } else {
      this.pendingFilters[key] = value;
    }
    // Auto-apply immediately on change
    this.apply.emit({ ...this.pendingFilters });
  }

  onDateChange(key: string, value: Date | string | null): void {
    if (!value) {
      this.onFilterChange(key, null);
      return;
    }

    const date = value instanceof Date ? value : new Date(value);
    this.onFilterChange(key, Number.isNaN(date.getTime()) ? null : date.toISOString());
  }

  onRemoveFilter(key: string): void {
    delete this.pendingFilters[key];
    this.filterRemove.emit({ key });
    this.apply.emit({ ...this.pendingFilters });
  }

  onClearFilters(): void {
    this.pendingFilters = {};
    this.reset.emit();
  }

  getActiveFilterEntries(): { key: string; label: string; displayValue: string }[] {
    const cfg = [...this.panelConfig(), ...this.additionalFilters()];
    const entries: { key: string; label: string; displayValue: string }[] = [];

    for (const [key, value] of Object.entries(this.pendingFilters)) {
      if (value === '' || value === null || value === undefined || (Array.isArray(value) && value.length === 0)) continue;
      if (this.META_KEYS.has(key)) continue;
      const filterCfg = cfg.find(c => c.key === key);
      if (!filterCfg) continue; // skip unknown keys
      const label = filterCfg.label;
      let displayValue = String(value);
      if (filterCfg.options) {
        displayValue = (Array.isArray(value) ? value : [value]).map(v =>
          filterCfg.options!.find(o => String(o.value) === String(v))?.label ?? String(v)).join(', ');
      } else if (filterCfg.type === 'date' || filterCfg.type === 'date-range') {
        const d = new Date(value);
        if (!isNaN(d.getTime())) {
          displayValue = d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        }
      }
      entries.push({ key, label, displayValue });
    }
    return entries;
  }
}