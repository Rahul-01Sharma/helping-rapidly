import { ChangeDetectionStrategy, Component, computed, input, OnInit, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DateRange, MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

export interface DateRangePreset {
  id: string;
  label: string;
}

export interface DateRangeApplied {
  start: Date;
  end: Date;
}

const DAY_MS = 86_400_000;

/**
 * Shared date-range dropdown content (quick presets on the left, a separate
 * "From" and "To" calendar on the right). Put it inside a <mat-menu> using
 * <ng-template matMenuContent> so the draft resets every time the menu opens.
 */
@Component({
  selector: 'app-date-range-panel',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule, MatDatepickerModule, MatNativeDateModule],
  templateUrl: './date-range-panel.html',
  styleUrl: './date-range-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateRangePanelComponent implements OnInit {
  /** Quick ranges shown in the left column. */
  readonly presets = input<DateRangePreset[]>([]);
  /** Id of the active preset, or 'custom'. */
  readonly activeId = input<string>('custom');
  /** Currently applied range – used to pre-fill the calendars. */
  readonly from = input<Date | null>(null);
  readonly to = input<Date | null>(null);
  /** Latest selectable day (defaults to today). */
  readonly maxDate = input<Date | null>(new Date());
  /** Longest range allowed in days (0 = unlimited). */
  readonly maxDays = input<number>(366);

  readonly presetSelected = output<string>();
  readonly rangeApplied = output<DateRangeApplied>();
  readonly cancelled = output<void>();

  readonly draftStart = signal<Date | null>(null);
  readonly draftEnd = signal<Date | null>(null);
  private readonly touched = signal(false);

  readonly isCustom = computed(() => this.touched() || this.activeId() === 'custom');

  readonly fromSelection = computed(() => new DateRange<Date>(this.draftStart(), this.draftEnd()));

  readonly draftDays = computed(() => {
    const s = this.draftStart();
    const e = this.draftEnd();
    return s && e ? Math.round((this.strip(e).getTime() - this.strip(s).getTime()) / DAY_MS) + 1 : 0;
  });

  readonly tooLong = computed(() => this.maxDays() > 0 && this.draftDays() > this.maxDays());
  readonly canApply = computed(() => this.draftDays() > 0 && !this.tooLong());

  ngOnInit(): void {
    this.draftStart.set(this.from());
    this.draftEnd.set(this.to());
  }

  pickFrom(date: Date | null): void {
    if (!date) return;
    this.touched.set(true);
    this.draftStart.set(date);
    const end = this.draftEnd();
    if (!end || end < date) this.draftEnd.set(date);
  }

  pickTo(date: Date | null): void {
    if (!date) return;
    this.touched.set(true);
    this.draftEnd.set(date);
    const start = this.draftStart();
    if (!start || start > date) this.draftStart.set(date);
  }

  apply(): void {
    const start = this.draftStart();
    const end = this.draftEnd();
    if (start && end && this.canApply()) this.rangeApplied.emit({ start, end });
  }

  private strip(d: Date): Date {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
}
