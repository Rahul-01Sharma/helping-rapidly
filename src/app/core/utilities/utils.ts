import { AbstractControl, ValidatorFn } from '@angular/forms';

export class DateUtils {
  static formatDate(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  static formatDateTime(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  static formatTime(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  static getRelativeTime(date: Date | string): string {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return DateUtils.formatDate(date);
  }
}

export class CurrencyUtils {
  static format(amount: number, currency = 'INR'): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  static formatCompact(amount: number | undefined | null): string {
    if (amount === undefined || amount === null || Number.isNaN(amount)) amount = 0;
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
    if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
    return `₹${amount}`;
  }
}

export class StringUtils {
  static titleCase(str: string): string {
    return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }

  static truncate(str: string, length: number): string {
    return str.length > length ? str.substring(0, length) + '...' : str;
  }

  static generateId(): string {
    return crypto.randomUUID();
  }
}

export class NumberUtils {
  static formatCompact(num: number | undefined | null): string {
    if (num === undefined || num === null || Number.isNaN(num)) num = 0;
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return String(num);
  }

  static percentage(value: number, total: number): number {
    return total === 0 ? 0 : Math.round((value / total) * 100);
  }
}

export function formError(control: AbstractControl | null): string {
  const e = control?.errors;
  if (!e) return '';
  if (e['required'] || e['whitespace']) return 'This field is required';
  if (e['min']) return `Must be at least ${e['min'].min}`;
  if (e['max']) return `Must not exceed ${e['max'].max}`;
  if (e['minlength']) return `At least ${e['minlength'].requiredLength} characters`;
  if (e['maxlength']) return `At most ${e['maxlength'].requiredLength} characters`;
  if (e['pattern']) return 'Invalid format';
  if (e['matDatepickerMax']) return 'Date cannot be in the future';
  if (e['matDatepickerParse']) return 'Enter a valid date';
  return 'Invalid value';
}

export const noBlank: ValidatorFn = (c) =>
  typeof c.value === 'string' && c.value.length > 0 && !c.value.trim() ? { whitespace: true } : null;

/** Local yyyy-MM-dd. toISOString() shifts the day back in IST. */
export function toYmd(d: Date | string): string {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
