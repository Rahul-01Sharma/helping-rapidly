import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { CommonModule } from '@angular/common';
import { BaseDialogComponent } from '../../../../shared/dialogs/base-dialog/base-dialog.component';
import { BookingApiService } from '../../../../services/booking-api.service';
import { WorkerApiService } from '../../../../services/api-services';
import { UserApiService } from '../../../../services/user-api.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface QaDialogData {
  mode: 'add' | 'edit' | 'view';
  item?: any;
}

@Component({
  selector: 'app-qa-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, ReactiveFormsModule, BaseDialogComponent, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule
  ],
  templateUrl: './qa-dialog.html'
})
export class QaDialog implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<QaDialog>);
  public data: QaDialogData = inject(MAT_DIALOG_DATA);
  
  private bookingService = inject(BookingApiService);
  private workerService = inject(WorkerApiService);
  private userService = inject(UserApiService);

  form: FormGroup;
  isViewMode = false;

  bookings: any[] = [];
  workers: any[] = [];
  inspectors: any[] = [];

  constructor() {
    this.isViewMode = this.data.mode === 'view';

    this.form = this.fb.group({
      bookingId: [{ value: '', disabled: this.isViewMode }, Validators.required],
      workerId: [{ value: '', disabled: this.isViewMode }, Validators.required],
      inspectorId: [{ value: '', disabled: this.isViewMode }, Validators.required],
      score: [{ value: null, disabled: this.isViewMode }, [Validators.required, Validators.min(0), Validators.max(100)]],
      notes: [{ value: '', disabled: this.isViewMode }],
      isGpsFraudDetected: [{ value: false, disabled: this.isViewMode }]
    });

    if (this.data.item) {
      this.form.patchValue({
        bookingId: this.data.item.bookingId,
        workerId: this.data.item.workerId || this.data.item.worker,
        inspectorId: this.data.item.inspectorId || this.data.item.inspector,
        score: this.data.item.score,
        notes: this.data.item.notes || this.data.item.issues,
        isGpsFraudDetected: this.data.item.isGpsFraudDetected || false
      });
    }
  }

  async ngOnInit() {
    try {
      const q = QueryBuilder.create().withPage(1, 100).build();
      await Promise.all([
        this.bookingService.loadAll(q),
        this.workerService.loadAll(q),
        this.userService.loadAll(q)
      ]);
      this.bookings = this.bookingService.items();
      this.workers = this.workerService.items();
      // Filter out only admins/inspectors if needed, or just list all users
      this.inspectors = this.userService.items();
    } catch (e) {
      console.error('Failed to load dropdown data', e);
    }
  }

  onSubmit() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
