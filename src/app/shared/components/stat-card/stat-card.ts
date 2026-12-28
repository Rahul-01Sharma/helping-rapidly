import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

export type StatCardType = 'revenue' | 'bookings' | 'complaints' | 'workers' | 'customers' | 'leads' | 'amc' | 'inventory' | 'primary' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss',
  host: {
    '[attr.role]': "clickable() ? 'button' : null",
    '[attr.tabindex]': 'clickable() ? 0 : null',
    '[attr.aria-pressed]': 'clickable() ? selected() : null',
  },
})
export class StatCard {
  title = input.required<string>();
  value = input.required<string | number>();
  icon = input.required<string>();
  change = input<number>(0);
  changeLabel = input<string>('vs last month');
  color = input<StatCardType>('revenue');
  prefix = input<string>('');
  suffix = input<string>('');
  subtitle = input<string>('');
  clickable = input(false);
  selected = input(false);

  get isNumeric(): boolean {
    return typeof this.value() === 'number';
  }

  get displayValue(): string | number {
    const val = this.value();
    if (val === undefined || val === null || val === 'undefined' || Number.isNaN(val)) {
      return 0;
    }
    return typeof val === 'number' ? val.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : val;
  }

  get isValidChange(): boolean {
    const c = this.change();
    if (c === undefined || c === null || Number.isNaN(c) || !isFinite(c)) return false;
    return c !== 0;
  }

  get changeClass(): string {
    return this.change() >= 0 ? 'text-green-500' : 'text-red-500';
  }

  get changeIcon(): string {
    return this.change() >= 0 ? 'trending_up' : 'trending_down';
  }

  abs(val: number): number | string {
    if (val === undefined || val === null || Number.isNaN(val) || !isFinite(val)) return '0';
    return Math.abs(val);
  }

  get mappedColorClass(): string {
    const colors: Record<StatCardType, string> = {
      revenue: 'primary',
      bookings: 'success',
      complaints: 'danger',
      workers: 'success',
      customers: 'primary',
      leads: 'warning',
      amc: 'primary',
      inventory: 'warning',
      primary: 'primary',
      success: 'success',
      warning: 'warning',
      danger: 'danger'
    };
    return colors[this.color()] || 'primary';
  }
}
