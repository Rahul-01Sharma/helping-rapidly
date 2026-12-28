import { Component, Input, Output, EventEmitter, forwardRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule, FormControl } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounceTime } from 'rxjs/operators';

export interface SelectOption {
  id: string;
  name: string;
  displayId: string;
}

@Component({
  selector: 'app-searchable-select',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    MatAutocompleteModule, 
    MatInputModule, 
    MatFormFieldModule,
    MatIconModule
  ],
  templateUrl: './searchable-select.html',
  styleUrl: './searchable-select.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SearchableSelect),
      multi: true
    }
  ]
})
export class SearchableSelect implements ControlValueAccessor {
  @Input() label: string = 'Select';
  @Input() placeholder: string = 'Search...';
  
  private _options: SelectOption[] = [];
  @Input() set options(val: SelectOption[]) {
    this._options = val || [];
  }
  get options(): SelectOption[] {
    return this._options;
  }

  @Output() selectionChange = new EventEmitter<SelectOption>();

  searchControl = new FormControl('');
  searchValue = toSignal(this.searchControl.valueChanges.pipe(debounceTime(300)), { initialValue: '' });
  
  filteredOptions = computed(() => {
    const val = this.searchValue();
    const filterValue = typeof val === 'string' ? val.toLowerCase() : ((val as any)?.name || '').toLowerCase();
    
    if (!filterValue) return this.options.slice(0, 5);
    
    return this.options.filter(option => 
      option.name.toLowerCase().includes(filterValue) || 
      option.displayId.toLowerCase().includes(filterValue)
    ).slice(0, 5);
  });

  onChange: any = () => {};
  onTouched: any = () => {};

  displayFn(option: SelectOption): string {
    return option && option.name ? option.name : '';
  }

  onOptionSelected(event: any) {
    const selected = event.option.value;
    this.onChange(selected.id);
    this.selectionChange.emit(selected);
  }

  writeValue(obj: any): void {
    if (obj) {
      const selectedOpt = this.options.find(o => o.id === obj);
      if (selectedOpt) {
        this.searchControl.setValue(selectedOpt as any, { emitEvent: false });
      }
    } else {
      this.searchControl.setValue('', { emitEvent: false });
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    if (isDisabled) {
      this.searchControl.disable();
    } else {
      this.searchControl.enable();
    }
  }
}
