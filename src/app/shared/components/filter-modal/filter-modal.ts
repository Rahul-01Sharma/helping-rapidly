import { Component, Inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { MultiselectTools } from '../multiselect-tools';
import { FilterConfig, isMultiStatus, isToggleFilter, isBinaryStatus, positiveToggleOption } from '../filter-panel/filter-panel';

export interface FilterModalData {
  config: FilterConfig[];
  activeFilters: Record<string, any>;
}

@Component({
  selector: 'app-filter-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    FormsModule,
    MultiselectTools
  ],
  templateUrl: './filter-modal.html',
  styleUrl: './filter-modal.scss'
})
export class FilterModalComponent {
  config = signal<FilterConfig[]>([]);
  panelConfig = computed(() => this.config().filter(f => !isToggleFilter(f)));
  additionalFilters = computed(() => this.config().filter(f => isToggleFilter(f) && !isBinaryStatus(f)));
  
  additionalOptions = computed(() => this.additionalFilters().map(filter => ({
    id: filter.key, key: filter.key, label: filter.label,
    value: positiveToggleOption(filter).value,
    negativeValue: filter.options!.find(option => option.value !== '' && option.value != null && option !== positiveToggleOption(filter))!.value,
  })));

  pendingFilters: Record<string, any> = {};

  constructor(
    public dialogRef: MatDialogRef<FilterModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: FilterModalData
  ) {
    this.config.set(data.config || []);
    // Copy active filters into pending to allow drafting
    this.pendingFilters = { ...(data.activeFilters || {}) };
  }

  isMultiple = isMultiStatus;
  
  selectOptions(filter: FilterConfig) {
    return filter.options?.filter(o => o.value !== '' && o.value != null) ?? [];
  }

  selectValue(filter: FilterConfig) {
    const val = this.pendingFilters[filter.key];
    if (this.isMultiple(filter)) return Array.isArray(val) ? val : (val ? [val] : []);
    return val;
  }

  onFilterChange(key: string, value: any): void {
    if (value === '' || value === null || (Array.isArray(value) && value.length === 0)) {
      delete this.pendingFilters[key];
    } else {
      this.pendingFilters[key] = value;
    }
  }

  onDateChange(key: string, date: Date | null): void {
    if (!date) delete this.pendingFilters[key];
    else this.pendingFilters[key] = date.toISOString();
  }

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
  }

  onClear(): void {
    this.pendingFilters = {};
  }

  onApply(): void {
    this.dialogRef.close(this.pendingFilters);
  }
}

