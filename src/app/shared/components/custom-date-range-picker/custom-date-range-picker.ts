import { Component, EventEmitter, Output, model } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { DateRange } from '@angular/material/datepicker';

@Component({
  selector: 'app-custom-date-range-picker',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatDatepickerModule, MatNativeDateModule, MatIconModule],
  templateUrl: './custom-date-range-picker.html',
  styleUrl: './custom-date-range-picker.scss'
})
export class CustomDateRangePickerComponent {
  @Output() rangeSelected = new EventEmitter<{ start: Date, end: Date, label: string }>();
  @Output() cancel = new EventEmitter<void>();

  selectedRange = model<DateRange<Date>>(new DateRange<Date>(null, null));

  onDateSelected(date: Date) {
    const current = this.selectedRange();
    
    if (!current?.start || current?.end) {
      this.selectedRange.set(new DateRange<Date>(date, null));
    } else {
      const start = current.start;
      if (date < start) {
        this.selectedRange.set(new DateRange<Date>(date, start));
      } else {
        this.selectedRange.set(new DateRange<Date>(start, date));
      }
    }
  }

  apply() {
    const range = this.selectedRange();
    if (range?.start && range?.end) {
      this.rangeSelected.emit({ start: range.start, end: range.end, label: 'Custom' });
    }
  }

  onCancel() {
    this.cancel.emit();
  }
}
