import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { ConfirmDialog } from '../../../../shared/dialogs/confirm-dialog/confirm-dialog';
import { ToastService } from '../../../../services/toast.service';
import { PermissionService } from '../../../../core/permissions/permission.service';
import {
  DEFAULT_PLATFORM_SETTINGS,
  PlatformSettings,
  PlatformSettingsService,
  SettingsChange,
} from '../../../../services/platform-settings.service';

type SectionId = 'tax' | 'booking' | 'events' | 'pricing' | 'history';

interface SettingField {
  key: keyof PlatformSettings;
  label: string;
  hint: string;
  icon: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}

interface FieldChange {
  label: string;
  from: string;
  to: string;
}

/** Labels, units and limits shared by the form, the change summary and the history list. */
const FIELDS: Record<keyof PlatformSettings, SettingField> = {
  gstPercentage: { key: 'gstPercentage', label: 'GST on platform fee', hint: 'Charged on the platform commission, not on the service price.', icon: 'receipt_long', unit: '%', min: 0, max: 28, step: 0.5 },
  platformFeePercentage: { key: 'platformFeePercentage', label: 'Platform fee', hint: 'Commission kept from each completed job.', icon: 'percent', unit: '%', min: 0, max: 50, step: 0.5 },
  minimumWithdrawalAmount: { key: 'minimumWithdrawalAmount', label: 'Minimum withdrawal', hint: 'Smallest amount a worker can withdraw from the wallet.', icon: 'account_balance_wallet', unit: '₹', min: 0, max: 100000, step: 50 },
  freeCancellationMinutes: { key: 'freeCancellationMinutes', label: 'Free cancellation window', hint: 'Customers can cancel without a penalty within this time after booking.', icon: 'event_busy', unit: 'min', min: 0, max: 1440, step: 1 },
  lateCancellationPenaltyPercentage: { key: 'lateCancellationPenaltyPercentage', label: 'Late cancellation penalty', hint: 'Charged when a customer cancels after the free window.', icon: 'money_off', unit: '%', min: 0, max: 100, step: 1 },
  customerNoShowPenaltyPercentage: { key: 'customerNoShowPenaltyPercentage', label: 'Customer no-show penalty', hint: 'Charged when the customer is not available at the visit.', icon: 'person_off', unit: '%', min: 0, max: 100, step: 1 },
  workerWaitingGraceMinutes: { key: 'workerWaitingGraceMinutes', label: 'Worker waiting grace', hint: 'How long a worker waits at the address before marking no-show.', icon: 'hourglass_top', unit: 'min', min: 0, max: 120, step: 1 },
  workerOfferAcceptanceMinutes: { key: 'workerOfferAcceptanceMinutes', label: 'Offer acceptance time', hint: 'Time a worker has to accept a job offer before it moves on.', icon: 'timer', unit: 'min', min: 1, max: 60, step: 1 },
};

/** Section that shows each field, used to jump to and flag invalid values. */
const FIELD_SECTION: Record<keyof PlatformSettings, SectionId> = {
  platformFeePercentage: 'tax',
  gstPercentage: 'tax',
  minimumWithdrawalAmount: 'tax',
  freeCancellationMinutes: 'booking',
  lateCancellationPenaltyPercentage: 'booking',
  customerNoShowPenaltyPercentage: 'booking',
  workerWaitingGraceMinutes: 'booking',
  workerOfferAcceptanceMinutes: 'booking',
};

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    ReactiveFormsModule, DatePipe, DecimalPipe, NgTemplateOutlet,
    MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule,
    MatProgressSpinnerModule, MatTooltipModule, PageHeader,
  ],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsPage implements OnInit {
  private fb = inject(FormBuilder);
  private settingsService = inject(PlatformSettingsService);
  private permissions = inject(PermissionService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);

  readonly sections: { id: SectionId; label: string; icon: string; description: string; phase?: string }[] = [
    { id: 'tax', label: 'Tax & Fees', icon: 'account_balance', description: 'GST, commission and payouts' },
    { id: 'booking', label: 'Booking Rules', icon: 'rule', description: 'Cancellation, no-show and timeouts' },
    { id: 'events', label: 'Events & Disasters', icon: 'flood', description: 'Pause or surge zones during events', phase: 'Soon' },
    { id: 'pricing', label: 'Pricing Rules', icon: 'price_change', description: 'Night, emergency and weekend charges', phase: 'Soon' },
    { id: 'history', label: 'Change History', icon: 'history', description: 'Who changed what, and when' },
  ];

  readonly taxFields = [FIELDS.platformFeePercentage, FIELDS.gstPercentage, FIELDS.minimumWithdrawalAmount];
  readonly cancellationFields = [FIELDS.freeCancellationMinutes, FIELDS.lateCancellationPenaltyPercentage, FIELDS.customerNoShowPenaltyPercentage];
  readonly workerFields = [FIELDS.workerWaitingGraceMinutes, FIELDS.workerOfferAcceptanceMinutes];

  activeSection = signal<SectionId>('tax');
  isLoading = signal(true);
  isSaving = signal(false);
  loadError = signal('');
  history = signal<SettingsChange[]>([]);
  isHistoryLoading = signal(false);
  sampleAmount = signal(1000);

  readonly canEdit = this.permissions.hasPermission('config', 'manage' as any);

  form = this.fb.nonNullable.group(
    (Object.keys(FIELDS) as (keyof PlatformSettings)[]).reduce(
      (controls, key) => ({
        ...controls,
        [key]: [DEFAULT_PLATFORM_SETTINGS[key], [Validators.required, Validators.min(FIELDS[key].min), Validators.max(FIELDS[key].max)]],
      }),
      {} as Record<keyof PlatformSettings, any>,
    ),
  );

  private saved = signal<PlatformSettings>({ ...DEFAULT_PLATFORM_SETTINGS });
  private formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  private formStatus = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  /** Enabled fields that currently fail validation. */
  invalidFields = computed(() => {
    this.formValue();
    this.formStatus();
    return (Object.keys(FIELDS) as (keyof PlatformSettings)[])
      .filter((key) => this.form.controls[key].enabled && this.form.controls[key].invalid)
      .map((key) => ({ key, label: FIELDS[key].label, section: FIELD_SECTION[key] }));
  });

  invalidSections = computed(() => new Set(this.invalidFields().map((f) => f.section)));

  /** Fields whose value differs from what is saved on the server. */
  changes = computed<FieldChange[]>(() => {
    const current = this.formValue();
    const saved = this.saved();
    return (Object.keys(FIELDS) as (keyof PlatformSettings)[])
      .filter((key) => current[key] !== undefined && Number(current[key]) !== Number(saved[key]))
      .map((key) => ({
        label: FIELDS[key].label,
        from: this.formatValue(key, saved[key]),
        to: this.formatValue(key, Number(current[key])),
      }));
  });

  /** Mirrors WorkerEarningsCalculationService: GST is charged on the platform fee, both deducted from the job amount. */
  preview = computed(() => {
    const v = this.formValue();
    const gross = Math.max(0, Number(this.sampleAmount()) || 0);
    const feePct = Number(v.platformFeePercentage) || 0;
    const gstPct = Number(v.gstPercentage) || 0;
    const fee = this.round(gross * (feePct / 100));
    const gst = this.round(fee * (gstPct / 100));
    const worker = this.round(gross - fee - gst);
    const platform = this.round(fee + gst);
    return {
      gross, fee, gst, worker, platform, feePct, gstPct,
      workerShare: gross > 0 ? (worker / gross) * 100 : 0,
    };
  });

  /** Plain-language summary of the cancellation policy customers see. */
  policyPreview = computed(() => {
    const v = this.formValue();
    return {
      freeMinutes: Number(v.freeCancellationMinutes) || 0,
      latePenalty: Number(v.lateCancellationPenaltyPercentage) || 0,
      noShowPenalty: Number(v.customerNoShowPenaltyPercentage) || 0,
      graceMinutes: Number(v.workerWaitingGraceMinutes) || 0,
      offerMinutes: Number(v.workerOfferAcceptanceMinutes) || 0,
    };
  });

  async ngOnInit(): Promise<void> {
    if (!this.canEdit) this.form.disable();
    await this.load();
  }

  async load(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set('');
    try {
      const settings = await this.settingsService.get();
      this.saved.set(settings);
      this.form.reset(settings);
      this.revealInvalidFields();
    } catch (e: any) {
      this.loadError.set(e?.message || 'Could not load settings.');
    } finally {
      this.isLoading.set(false);
    }
  }

  selectSection(id: SectionId): void {
    this.activeSection.set(id);
    if (id === 'history' && this.history().length === 0) this.loadHistory();
  }

  async loadHistory(): Promise<void> {
    this.isHistoryLoading.set(true);
    try {
      this.history.set(await this.settingsService.getHistory());
    } catch {
      this.toast.error('Could not load change history.');
    } finally {
      this.isHistoryLoading.set(false);
    }
  }

  discard(): void {
    this.form.reset(this.saved());
    this.revealInvalidFields();
  }

  /** Marks saved values that break the rules (e.g. 0 min offer time) so their errors show immediately. */
  private revealInvalidFields(): void {
    (Object.keys(FIELDS) as (keyof PlatformSettings)[]).forEach((key) => {
      const control = this.form.controls[key];
      if (control.enabled && control.invalid) control.markAsTouched();
    });
  }

  async save(): Promise<void> {
    if (!this.canEdit) return;

    const invalid = this.invalidFields();
    if (invalid.length > 0) {
      this.form.markAllAsTouched();
      const first = invalid[0];
      this.activeSection.set(first.section);
      const f = FIELDS[first.key];
      this.toast.error(`${f.label} must be between ${f.min} and ${f.max} ${f.unit}.`.replace(' %.', '%.'));
      setTimeout(() => document.getElementById('setting-' + first.key)?.focus());
      return;
    }
    if (this.changes().length === 0) return;

    const count = this.changes().length;
    const confirmed = await firstValueFrom(
      this.dialog
        .open(ConfirmDialog, {
          width: '460px',
          data: {
            title: `Save ${count} ${count === 1 ? 'change' : 'changes'}?`,
            message: 'New values apply to new bookings only. Existing bookings keep their original rates.',
            confirmText: 'Save changes',
            icon: 'tune',
          },
        })
        .afterClosed(),
    );
    if (!confirmed) return;

    this.isSaving.set(true);
    try {
      const value = this.form.getRawValue() as PlatformSettings;
      const message = await this.settingsService.save(value);
      this.saved.set({ ...value });
      this.form.reset(value);
      this.history.set([]);
      this.toast.success(message);
    } catch (e: any) {
      this.toast.error(e?.message || 'Failed to save settings.');
    } finally {
      this.isSaving.set(false);
    }
  }

  fieldError(key: keyof PlatformSettings): string {
    const control = this.form.controls[key];
    if (!control.touched || control.valid) return '';
    const f = FIELDS[key];
    return control.hasError('required') ? 'Required' : `Between ${f.min} and ${f.max}`;
  }

  /** Readable per-field diff for one audit entry. */
  historyChanges(entry: SettingsChange): FieldChange[] {
    const parse = (json: string | null): Record<string, unknown> => {
      try { return json ? JSON.parse(json) : {}; } catch { return {}; }
    };
    const oldValues = parse(entry.oldValues);
    const newValues = parse(entry.newValues);
    return (Object.keys(FIELDS) as (keyof PlatformSettings)[])
      .map((key) => {
        const pascal = key.charAt(0).toUpperCase() + key.slice(1);
        return { key, from: oldValues[pascal] ?? oldValues[key], to: newValues[pascal] ?? newValues[key] };
      })
      .filter((c) => c.to !== undefined && Number(c.from) !== Number(c.to))
      .map((c) => ({
        label: FIELDS[c.key].label,
        from: c.from === undefined ? '—' : this.formatValue(c.key, Number(c.from)),
        to: this.formatValue(c.key, Number(c.to)),
      }));
  }

  private formatValue(key: keyof PlatformSettings, value: number): string {
    const unit = FIELDS[key].unit;
    if (unit === '₹') return `₹${value.toLocaleString('en-IN')}`;
    return `${value} ${unit}`.replace(' %', '%');
  }

  private round(value: number): number {
    return Math.round(value * 100) / 100;
  }
}
