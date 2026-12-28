import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { FilterConfig, FilterPanel, isBinaryStatus, isMultiStatus, isToggleFilter } from './filter-panel';
import { SearchBar } from '../search-bar/search-bar';

const binary: FilterConfig = { key: 'isActive', label: 'Status', type: 'select', options: [
  { label: 'Active', value: true }, { label: 'Inactive', value: false },
] };
const status: FilterConfig = { key: 'status', label: 'Status', type: 'select', options: [
  { label: 'All Statuses', value: '' }, { label: 'Pending', value: 0 },
  { label: 'Paid', value: 1 }, { label: 'Failed', value: 2 },
] };

describe('shared status filters', () => {
  it('does not show empty multiselect arrays as active filters', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [status]);
    fixture.componentRef.setInput('activeFilters', { status: [] });
    fixture.detectChanges();
    expect(fixture.componentInstance.getActiveFilterEntries()).toEqual([]);
  });
  it('moves only Active/Inactive options out of the panel', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [binary, status]);
    fixture.detectChanges();
    expect(fixture.componentInstance.panelConfig()).toEqual([status]);
    expect(isBinaryStatus(binary)).toBe(true);
    expect(isMultiStatus(status)).toBe(true);
    expect(isBinaryStatus({ ...binary, options: [{ label: 'Yes', value: true }, { label: 'No', value: false }] })).toBe(false);
  });

  it('normalizes URL status values and displays labels for every selection', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [status]);
    fixture.componentRef.setInput('activeFilters', { status: ['0', '1'], page: 3 });
    fixture.detectChanges();
    expect(fixture.componentInstance.selectValue(status)).toEqual([0, 1]);
    expect(fixture.componentInstance.getActiveFilterEntries()).toEqual([
      { key: 'status', label: 'Status', displayValue: 'Pending, Paid' },
    ]);
    fixture.componentRef.setInput('activeFilters', { status: '0' });
    fixture.detectChanges();
    expect(fixture.componentInstance.selectValue(status)).toEqual([0]);
  });

  it('preserves other filters and clears an empty multi-selection', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('activeFilters', { isActive: false, role: 'Worker' });
    fixture.detectChanges();
    const apply = vi.fn();
    fixture.componentInstance.apply.subscribe(apply);
    fixture.componentInstance.onFilterChange('status', [0, 1]);
    expect(apply).toHaveBeenLastCalledWith({ isActive: false, role: 'Worker', status: [0, 1] });
    fixture.componentInstance.onFilterChange('status', []);
    expect(apply).toHaveBeenLastCalledWith({ isActive: false, role: 'Worker' });
  });

  it('shows a Filters button (with count) instead of inline controls', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [status]);
    fixture.componentRef.setInput('activeFilters', { status: [0, 1] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
    expect(fixture.nativeElement.querySelector('.filter-btn').textContent).toContain('Filters (1)');
    expect(fixture.nativeElement.querySelector('.clear-all-btn').textContent).toContain('Clear All Filters');
    expect(fixture.componentInstance.selectOptions(status).map(o => o.value)).toEqual([0, 1, 2]);
  });

  it('clears all selections and follows external reset state', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [status]);
    fixture.componentRef.setInput('activeFilters', { status: [0, 2] });
    fixture.detectChanges();
    const reset = vi.fn();
    fixture.componentInstance.reset.subscribe(reset);
    fixture.componentInstance.onClearFilters();
    expect(reset).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.selectValue(status)).toEqual([]);
    fixture.componentRef.setInput('activeFilters', {});
    fixture.detectChanges();
    expect(fixture.componentInstance.getActiveFilterEntries()).toEqual([]);
  });

  it('applies Active by default and after reset, preserving other filters', () => {
    const fixture = TestBed.createComponent(SearchBar);
    const change = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(change);
    fixture.componentRef.setInput('filterConfig', [binary]);
    fixture.componentRef.setInput('activeFilters', { role: 'Worker' });
    fixture.detectChanges();
    expect(change).toHaveBeenLastCalledWith({ role: 'Worker', isActive: true });
    expect(fixture.nativeElement.textContent).toContain('Status');
    expect(fixture.nativeElement.querySelector('[role="switch"]').getAttribute('aria-checked')).toBe('true');
    fixture.componentRef.setInput('activeFilters', { isActive: false });
    fixture.detectChanges();
    expect(change).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('activeFilters', {});
    fixture.detectChanges();
    expect(change).toHaveBeenLastCalledWith({ isActive: true });
  });

  it('switches both ways using one compact control and restores URL state', () => {
    const fixture = TestBed.createComponent(SearchBar);
    fixture.componentRef.setInput('filterConfig', [binary]);
    fixture.componentRef.setInput('activeFilters', { role: 'Worker' });
    fixture.detectChanges();
    const change = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(change);
    fixture.nativeElement.querySelector('[role="switch"]').click();
    expect(change).toHaveBeenLastCalledWith({ role: 'Worker', isActive: false });
    fixture.componentRef.setInput('activeFilters', { role: 'Worker', isActive: 'false' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="switch"]').getAttribute('aria-checked')).toBe('false');
    fixture.nativeElement.querySelector('[role="switch"]').click();
    expect(change).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelectorAll('[role="switch"]')).toHaveLength(1);
    expect(change).toHaveBeenLastCalledWith({ role: 'Worker', isActive: true });
  });
});

describe('search clear control', () => {
  it('clears typed text, emits an empty search and restores input focus', () => {
    const fixture = TestBed.createComponent(SearchBar);
    const change = vi.fn();
    fixture.componentInstance.searchChange.subscribe(change);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(fixture.nativeElement.querySelector('.clear-search')).not.toBeNull();
    input.value = 'Some search';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(change).toHaveBeenLastCalledWith('Some search');
    fixture.nativeElement.querySelector('.clear-search').click();
    fixture.detectChanges();
    expect(input.value).toBe('');
    expect(change).toHaveBeenLastCalledWith('');
    expect(document.activeElement).toBe(input);
    expect(fixture.nativeElement.querySelector('.clear-search')).not.toBeNull();
  });

  it('synchronizes externally supplied search values', () => {
    const fixture = TestBed.createComponent(SearchBar);
    fixture.componentRef.setInput('value', 'Initial search');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input').value).toBe('Initial search');
    fixture.componentRef.setInput('value', 'Updated search');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input').value).toBe('Updated search');
  });
});


describe('boolean toggles and enum filters', () => {
  const yesNo: FilterConfig = { key: 'requiresInspection', label: 'Requires Inspection', type: 'select', options: [
    { label: 'All', value: '' }, { label: 'Yes', value: true }, { label: 'No', value: false },
  ] };

  it('keeps only Status beside search without defaulting additional filters', () => {
    const fixture = TestBed.createComponent(SearchBar);
    const change = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(change);
    fixture.componentRef.setInput('filterConfig', [binary, yesNo]);
    fixture.componentRef.setInput('activeFilters', { isActive: false });
    fixture.detectChanges();
    expect(change).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('[role="switch"]')).toHaveLength(1);
  });

  it('applies only checked flags and removes unchecked flags without losing status', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    const second = { ...yesNo, key: 'instant', label: 'Instant Bookable' };
    fixture.componentRef.setInput('config', [binary, yesNo, second]);
    fixture.componentRef.setInput('activeFilters', { isActive: true });
    fixture.detectChanges();
    const panel = fixture.componentInstance;
    expect(panel.pendingFilters).toEqual({ isActive: true });
    expect(panel.additionalOptions().map(option => option.label)).toEqual(['Requires Inspection', 'Instant Bookable']);
    panel.onAdditionalChange(['requiresInspection', 'instant']);
    expect(panel.pendingFilters).toEqual({ isActive: true, requiresInspection: true, instant: true });
    panel.onAdditionalChange(['instant']);
    expect(panel.pendingFilters).toEqual({ isActive: true, instant: true });
    expect(panel.additionalSelection()).toEqual(['instant']);
    expect(panel.getActiveFilterEntries()).toEqual([{ key: 'instant', label: 'Instant Bookable', displayValue: 'Yes' }]);
    panel.onAdditionalChange([]);
    expect(panel.pendingFilters).toEqual({ isActive: true });
  });

  it('does not recreate No filters after Clear all or chip removal', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [binary, yesNo]);
    fixture.componentRef.setInput('activeFilters', { isActive: true, requiresInspection: false });
    fixture.detectChanges();
    const panel = fixture.componentInstance;
    const apply = vi.fn();
    panel.apply.subscribe(apply);
    panel.onClearFilters();
    fixture.componentRef.setInput('activeFilters', { isActive: true });
    fixture.detectChanges();
    expect(panel.pendingFilters).toEqual({ isActive: true });
    expect(panel.getActiveFilterEntries()).toEqual([]);
    expect(panel.additionalSelection()).toEqual([]);
    expect(apply).not.toHaveBeenCalled();
    panel.onAdditionalChange(['requiresInspection']);
    panel.onRemoveFilter('requiresInspection');
    fixture.componentRef.setInput('activeFilters', { isActive: true });
    fixture.detectChanges();
    expect(panel.getActiveFilterEntries()).toEqual([]);
    expect(panel.pendingFilters).toEqual({ isActive: true });
  });

  it('supports two-value enums while leaving entity lookups single-select', () => {
    const twoValues: FilterConfig = { key: 'refundType', label: 'Refund Type', type: 'select', multiple: true, options: [
      { label: 'Full', value: 0 }, { label: 'Partial', value: 1 },
    ] };
    const lookup: FilterConfig = { ...twoValues, key: 'workerId', multiple: undefined };
    expect(isMultiStatus(twoValues)).toBe(true);
    expect(isMultiStatus(lookup)).toBe(false);
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', [yesNo, twoValues, lookup]);
    fixture.componentRef.setInput('activeFilters', { refundType: ['0', '1'], requiresInspection: false });
    fixture.detectChanges();
    expect(fixture.componentInstance.panelConfig()).toEqual([twoValues, lookup]);
    expect(fixture.componentInstance.selectValue(twoValues)).toEqual([0, 1]);
    expect(fixture.componentInstance.getActiveFilterEntries()).toEqual([{ key: 'refundType', label: 'Refund Type', displayValue: 'Full, Partial' }, { key: 'requiresInspection', label: 'Requires Inspection', displayValue: 'No' }]);
  });
});
