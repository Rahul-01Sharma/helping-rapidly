import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface PreviewField {
  key: string;
  label: string;
  type?: 'text' | 'date' | 'currency' | 'badge' | 'link';
  icon?: string;
  metric?: boolean;
}

@Component({
  selector: 'app-record-overview',
  standalone: true,
  imports: [MatIconModule],
  template: `
    <section class="preview-summary">
      <span class="preview-symbol"><mat-icon>{{ icon() }}</mat-icon></span>
      <div class="preview-summary-copy"><span class="preview-eyebrow">{{ section() }}</span><h3>{{ heading() || 'Record details' }}</h3></div>
      @if (status(); as state) { <span class="preview-status" [class.positive]="tone(state) === 'positive'" [class.attention]="tone(state) === 'attention'" [class.negative]="tone(state) === 'negative'"><i></i>{{ state }}</span> }
    </section>
    @if (metrics.length) {
      <section class="preview-section"><h4>At a glance</h4><dl class="preview-metrics">
        @for (field of metrics; track field.key) {
          <div class="preview-metric" [class.highlight]="field.type === 'currency'"><dt><mat-icon>{{ field.icon || 'bar_chart' }}</mat-icon>{{ field.label }}</dt><dd>{{ display(field) }}</dd></div>
        }
      </dl></section>
    }
    @if (details.length) {
      <section class="preview-section"><h4>Record information</h4><dl class="preview-details">
        @for (field of details; track field.key) { <div><dt>{{ field.label }}</dt><dd>{{ display(field) }}</dd></div> }
      </dl></section>
    }
    @if (description()) { <section class="preview-description"><h4>Description</h4><p>{{ description() }}</p></section> }
  `,
})
export class RecordOverview {
  heading = input('');
  section = input('Overview');
  icon = input('description');
  status = input('');
  description = input('');
  fields = input<PreviewField[]>([]);
  values = input<Record<string, any>>({});
  get metrics(): PreviewField[] { return this.fields().filter(f => f.metric || f.type === 'currency'); }
  get details(): PreviewField[] { return this.fields().filter(f => !f.metric && f.type !== 'currency'); }
  tone(value: string): string {
    if (/^(active|normal|resolved|completed|paid|success|approved|accepted)$/i.test(value)) return 'positive';
    if (/^(warning|pending|medium|open|in progress)$/i.test(value)) return 'attention';
    if (/^(critical|high|failed|rejected|inactive|suspended)$/i.test(value)) return 'negative';
    return 'neutral';
  }
  display(field: PreviewField): string {
    const value = this.values()[field.key];
    if (value === undefined || value === null || value === '') return '—';
    if (field.type === 'currency') {
      const amount = Number(value);
      return Number.isFinite(amount) ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount) : String(value);
    }
    if (field.type === 'date') {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-IN');
    }
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return typeof value === 'number' ? value.toLocaleString('en-IN') : String(value);
  }
}
