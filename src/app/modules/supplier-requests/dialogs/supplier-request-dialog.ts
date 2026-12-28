import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { SupplierRequestsService } from '../services/supplier-requests';
import { ToastService } from '../../../services/toast.service';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { WorkerProductRequest } from '../models/supplier-request';

export interface SupplierRequestDialogData {
  request: WorkerProductRequest;
  readOnly?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'data.readOnly === true' },
  selector: 'app-supplier-request-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule, CommonModule
  ],
  templateUrl: './supplier-request-dialog.html',
  styleUrl: './supplier-request-dialog.scss',
})
export class SupplierRequestDialog implements OnInit {
  readonly previewFields: PreviewField[] = [{"key":"serviceZoneName","label":"Service zone"},{"key":"acceptedBySupplierName","label":"Accepted by"}];
  dialogRef = inject(MatDialogRef<SupplierRequestDialog>);
  data: SupplierRequestDialogData = inject(MAT_DIALOG_DATA);

  request!: WorkerProductRequest;
  private service = inject(SupplierRequestsService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);
  saving = signal(false);
  errorMessage = signal('');
  permissionDenied = signal(false);

  get status(): number { return Number(this.request.status); }
  get canReview(): boolean {
    return this.data.readOnly === false && this.status === 0 && !this.permissionDenied();
  }

  ngOnInit(): void {
    this.request = this.data.request;
  }

  onAccept(): void {
    this.updateStatus(1);
  }

  onReject(): void {
    this.updateStatus(2);
  }

  onCancel(): void {
    if (!this.saving()) this.dialogRef.close(null);
  }

  private updateStatus(status: 1 | 2): void {
    if (!this.canReview || this.saving()) return;
    this.saving.set(true);
    this.errorMessage.set('');
    this.dialogRef.disableClose = true;
    this.service.updateRequestStatus(this.request.id, status).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.saving.set(false);
        this.dialogRef.disableClose = false;
      })
    ).subscribe({
      next: res => {
        if (!res.succeeded) {
          const message = res.messages?.join(', ') || 'Unable to update this request. Please try again.';
          this.errorMessage.set(message);
          this.toast.error(message);
          return;
        }
        this.toast.success(res.messages?.join(', ') || (status === 1 ? 'Request accepted successfully' : 'Request rejected successfully'));
        this.dialogRef.close({ updated: true });
      },
      error: err => {
        // HTTP errors are toasted centrally by errorInterceptor; do not toast twice.
        this.permissionDenied.set(err.status === 403);
        this.errorMessage.set(err.status === 403
          ? 'Your account is not authorized to accept or reject this request. This action requires a Supplier account with a linked supplier profile. Contact your administrator for access. No changes were saved.'
          : 'The request could not be updated. Please try again.');
      }
    });
  }
}
