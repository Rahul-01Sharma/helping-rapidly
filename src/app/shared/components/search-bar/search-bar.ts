import { FilterConfig, isBinaryStatus, positiveToggleOption } from '../filter-panel/filter-panel';
import { Component, input, output, computed, effect, untracked, linkedSignal, inject } from '@angular/core';
import { NavigationState } from '../../../core/state/navigation.state';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss',
})
export class SearchBar {
  private navState = inject(NavigationState);
  refreshing = this.navState.refreshing;

  /** Reloads the current page (re-creates it, so its data is fetched again). */
  refresh(): void {
    this.navState.refreshPage();
  }

  filterConfig = input<FilterConfig[]>([]);
  activeFilters = input<Record<string, any>>({});
  filtersChange = output<Record<string, any>>();
  statusFilters = computed(() => this.filterConfig().filter(isBinaryStatus));

  constructor() {
    effect(() => {
      const filters = { ...this.activeFilters() };
      let changed = false;
      for (const filter of this.statusFilters()) {
        if (filters[filter.key] == null || filters[filter.key] === '') {
          filters[filter.key] = positiveToggleOption(filter).value;
          changed = true;
        }
      }
      if (changed) untracked(() => this.filtersChange.emit(filters));
    });
  }

  isSelected(key: string, value: any): boolean {
    const filter = this.statusFilters().find(filter => filter.key === key);
    const selected = this.activeFilters()[key] ?? (filter ? positiveToggleOption(filter).value : undefined);
    return selected != null && String(selected).toLowerCase() === String(value).toLowerCase();
  }

  isActive(filter: FilterConfig): boolean {
    const active = positiveToggleOption(filter);
    return this.isSelected(filter.key, active.value);
  }

  toggleLabel(filter: FilterConfig, positive = this.isActive(filter)): string {
    const on = positiveToggleOption(filter);
    const option = positive ? on : filter.options!.find(o => o.value !== '' && o.value != null && o !== on)!;
    return option.label.toLowerCase() === 'deactive' ? 'Inactive' : option.label;
  }

  flipStatus(filter: FilterConfig): void {
    const active = this.isActive(filter);
    const positive = positiveToggleOption(filter);
    const option = active ? filter.options!.find(o => o.value !== '' && o.value != null && o !== positive)! : positive;
    this.toggleStatus(filter.key, option.value);
  }

  toggleStatus(key: string, value: any): void {
    const filters = { ...this.activeFilters() };
    if (this.isSelected(key, value)) return;
    filters[key] = value;
    this.filtersChange.emit(filters);
  }

  placeholder = input<string>('Search...');
  value = input<string>('');
  searchText = linkedSignal(() => this.value());
  searchChange = output<string>();

  onSearch(term: string): void {
    this.searchText.set(term);
    this.searchChange.emit(term);
  }
}