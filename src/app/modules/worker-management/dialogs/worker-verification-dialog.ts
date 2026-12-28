import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DatePipe, CurrencyPipe, CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../../../core/config/app.config';
import { ToastService } from '../../../services/toast.service';
import { API_ENDPOINTS, API_URL } from '../../../core/api/api-endpoints';
import { toBookingStatusValue } from '../../../shared/utils/booking-status.util';

export interface WorkerVerificationDialogData {
  worker: {
    id: string;
    firstName: string;
    lastName: string;
    workerCode: string;
    email?: string;
    phoneNumber?: string;
    primaryServiceCategoryName?: string;
    rating: number;
    totalJobsCompleted: number;
    onboardingStatus: number | string;
    profileImageUrl?: string;
    fullAddress?: string;
  };
}

@Component({
  host: { class: 'detail-view' },
  selector: 'app-worker-verification-dialog',
  standalone: true,
  imports: [
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatDividerModule, FormsModule, DatePipe, CurrencyPipe
  ],
  templateUrl: './worker-verification-dialog.html',
  styleUrl: './worker-verification-dialog.scss',
})
export class WorkerVerificationDialog implements OnInit {
  dialogRef = inject(MatDialogRef<WorkerVerificationDialog>);
  data: WorkerVerificationDialogData = inject(MAT_DIALOG_DATA);
  private http = inject(HttpClient);
  config = inject(APP_CONFIG);
  private toast: any = inject(ToastService);

  isLoading = signal(false);
  hasUpdates = false;
  onboardingDetails = signal<any>(null);
  documents = signal<any[]>([]);
  rejectionReasons: Record<string, string> = {};
  adminRemarks = '';

  // Bookings signals
  isBookingsLoading = signal(false);
  bookings = signal<any[]>([]);

  ngOnInit(): void {
    this.loadOnboardingStatus();
    this.loadDocuments();
    this.loadBookings();
  }

  loadOnboardingStatus(): void {
    this.isLoading.set(true);
    this.http.get<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.ADMIN_WORKER_VERIFICATION.STATUS(this.data.worker.id)}`)
      .subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.onboardingDetails.set(res.data);
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load onboarding status:', err);
          this.isLoading.set(false);
        }
      });
  }

  loadDocuments(): void {
    this.http.get<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER_DOCUMENT.GET_BY_WORKER(this.data.worker.id)}`)
      .subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.documents.set(res.data || []);
          }
        },
        error: (err) => {
          console.error('Failed to load documents:', err);
        }
      });
  }

  getDocumentTypeName(type: number | string): string {
    const t = String(type).toLowerCase();
    if (t === '0' || t === 'aadhaar' || t === 'aadhaarfront') return 'Aadhaar Card';
    if (t === '1' || t === 'pan') return 'PAN Card';
    if (t === '2' || t === 'police' || t === 'policeverification') return 'Police Verification Certificate';
    if (t === '3' || t === 'skill' || t === 'experiencecertificate') return 'Skill Certificate';
    if (t === '4' || t === 'other') return 'Other Document';
    if (t === '5' || t === 'aadhaarback') return 'Aadhaar Back';
    if (t === '6' || t === 'bankpassbook') return 'Bank Passbook';
    if (t === '7' || t === 'experience') return 'Experience Certificate';
    if (t === '8' || t === 'medicalcertificate') return 'Medical Certificate';
    if (t === '9' || t === 'selfie') return 'Selfie';
    return 'Other Document';
  }

  getStatusBadgeClass(status: number | string): string {
    const s = String(status).toLowerCase();
    if (s === '0' || s === 'pending') return 'status-pending';
    if (s === '1' || s === 'approved') return 'status-approved';
    if (s === '2' || s === 'rejected') return 'status-rejected';
    return '';
  }

  getStatusName(status: number | string): string {
    const s = String(status).toLowerCase();
    if (s === '0' || s === 'pending') return 'Pending';
    if (s === '1' || s === 'approved') return 'Approved';
    if (s === '2' || s === 'rejected') return 'Rejected';
    return 'Unknown';
  }

  // Onboarding status may arrive as the enum number or its name (e.g. "UnderVerification").
  currentOnboardingStatus(): number {
    const raw = this.onboardingDetails()?.onboardingStatusValue ?? this.data.worker.onboardingStatus;
    if (typeof raw === 'number') return raw;
    const names: Record<string, number> = {
      pending: 0, draft: 0, underreview: 1, underverification: 1, active: 2, suspended: 3, approved: 4,
      otpverified: 5, documentspending: 6, trainingpending: 7, declarationpending: 8, rejected: 9
    };
    const s = String(raw ?? '').replace(/\s/g, '').toLowerCase();
    return names[s] ?? (s !== '' && !isNaN(+s) ? +s : -1);
  }

  getOnboardingStatusName(status: number): string {
    const statuses: Record<number, string> = {
      0: 'Draft',
      1: 'Under Verification',
      2: 'Active',
      3: 'Suspended',
      4: 'Approved',
      5: 'OTP Verified',
      6: 'Documents Pending',
      7: 'Training Pending',
      8: 'Declaration Pending',
      9: 'Rejected'
    };
    return statuses[status] ?? 'Unknown';
  }

  getOnboardingStatusBadgeClass(status: number): string {
    switch (status) {
      case 0: return 'bg-gray-100 text-gray-800'; // Draft
      case 1: return 'bg-red-100 text-red-800';  // Under Verification
      case 2: return 'bg-red-150 text-red-850'; // Active
      case 3: return 'bg-red-100 text-red-800'; // Suspended
      case 4: return 'bg-red-100 text-red-800'; // Approved
      case 5: return 'bg-red-100 text-red-850'; // OTP Verified
      case 6: return 'bg-red-100 text-red-850'; // Documents Pending
      case 7: return 'bg-red-100 text-red-800'; // Training Pending
      case 8: return 'bg-red-100 text-red-800'; // Declaration Pending
      case 9: return 'bg-red-100 text-red-800';    // Rejected
      default: return 'bg-gray-100 text-gray-850';
    }
  }

  canReview(): boolean {
    const status = this.currentOnboardingStatus();
    // Lock if they are already in Training Pending (7) or beyond, or if Active(2), Suspended(3), Approved(4), Rejected(9)
    if (status >= 7 || status === 2 || status === 3 || status === 4 || status === 9) {
      return false;
    }
    return true;
  }

  downloadDocument(doc: any): void {
    const url = `${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER_DOCUMENT.DOWNLOAD(doc.id)}`;
    this.http.get<{url: string}>(url).subscribe({
      next: (response) => {
        const fileUrl = response.url.startsWith('http') ? response.url : `${this.config.apiBaseUrl}${response.url}`;
        this.http.get(fileUrl, { responseType: 'blob' }).subscribe({
          next: (blob) => {
            const filename = doc.fileUrl ? doc.fileUrl.split('/').pop() : 'document';
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
          },
          error: (err) => {
            console.error('Failed to download document blob:', err);
            this.toast.error('Failed to download document.');
          }
        });
      },
      error: (err) => {
        console.error('Failed to get document URL:', err);
        this.toast.error('Failed to download document.');
      }
    });
  }

  openDocument(docId: string): void {
    const url = `${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER_DOCUMENT.DOWNLOAD(docId)}`;
    this.http.get<{url: string}>(url).subscribe({
      next: (response) => {
        const fileUrl = response.url.startsWith('http') ? response.url : `${this.config.apiBaseUrl}${response.url}`;
        this.http.get(fileUrl, { responseType: 'blob' }).subscribe({
          next: (blob) => {
            const blobUrl = window.URL.createObjectURL(blob);
            window.open(blobUrl, '_blank');
            setTimeout(() => window.URL.revokeObjectURL(blobUrl), 10000);
          },
          error: (err) => {
            console.error('Failed to open document blob:', err);
            this.toast.error('Failed to open document.');
          }
        });
      },
      error: (err) => {
        console.error('Failed to get document URL:', err);
        this.toast.error('Failed to open document.');
      }
    });
  }

  getParsedOcrData(ocrJsonString: string | null): any {
    if (!ocrJsonString) return null;
    try {
      return JSON.parse(ocrJsonString);
    } catch {
      return null;
    }
  }

  approveDoc(docId: string): void {
    const payload = {
      documentId: docId,
      isApproved: true,
      performedByUserId: '00000000-0000-0000-0000-000000000000' // Placeholder for Admin user ID
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.ADMIN_WORKER_VERIFICATION.VERIFY_DOCUMENT}`, payload)
      .subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.hasUpdates = true;
            this.toast.success('Document approved successfully');
            this.loadOnboardingStatus();
            this.loadDocuments();
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to approve');
          }
        }
      });
  }

  rejectDoc(docId: string): void {
    const reason = this.rejectionReasons[docId]?.trim();
    if (!reason) {
      this.toast.error('Please enter a rejection reason.');
      return;
    }

    const payload = {
      documentId: docId,
      isApproved: false,
      rejectionReason: reason,
      performedByUserId: '00000000-0000-0000-0000-000000000000'
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.ADMIN_WORKER_VERIFICATION.VERIFY_DOCUMENT}`, payload)
      .subscribe({
        next: (res) => {
          if (res.succeeded) {
            this.hasUpdates = true;
            delete this.rejectionReasons[docId];
            this.toast.success('Document rejected');
            this.loadOnboardingStatus();
            this.loadDocuments();
          } else {
            this.toast.error(res.messages?.join(', ') || 'Failed to reject');
          }
        }
      });
  }

  verifyWorker(isApproved: boolean): void {
    if (!isApproved && !this.adminRemarks.trim()) {
      this.toast.error('Please provide a reason/remarks for rejection.');
      return;
    }

    this.isLoading.set(true);
    const payload = {
      workerId: this.data.worker.id,
      isApproved: isApproved,
      rejectionReason: isApproved ? null : this.adminRemarks,
      performedByUserId: '00000000-0000-0000-0000-000000000000'
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.ADMIN_WORKER_VERIFICATION.VERIFY_WORKER}`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.toast.success(isApproved ? 'Worker profile approved! Employee code generated.' : 'Worker profile rejected.');
            this.loadOnboardingStatus();
            this.loadDocuments();
            this.onClose(true);
          } else {
            this.toast.error(res.messages?.join(', ') || 'Verification action failed.');
          }
        },
        error: (err) => {
          this.isLoading.set(false);
          console.error(err);
          this.toast.error('An error occurred during verification.');
        }
      });
  }

  async loadBookings(): Promise<void> {
    this.isBookingsLoading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<any>(`${this.config.apiBaseUrl}/Booking/get-all`, {
          assignedWorkerId: this.data.worker.id,
          pageSize: 10,
          pageNumber: 1,
        })
      );
      if (res && res.succeeded) {
        const list = res.data?.data || res.data || [];
        this.bookings.set(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error('Failed to load worker bookings:', err);
    } finally {
      this.isBookingsLoading.set(false);
    }
  }

  getBookingStatusName(value: number | string): string {
    const status = toBookingStatusValue(value);
    const statuses = [
      'Pending',
      'Confirmed',
      'Worker Assigned',
      'Worker On The Way',
      'Worker Arrived',
      'Service Started',
      'Completed (Pending OTP)',
      'Completed',
      'Cancelled',
      'Rejected',
      'Refunded',
      'Pending Worker Acceptance',
      'No Worker Available',
    ];
    return statuses[status] ?? 'Unknown';
  }

  getBookingStatusBadgeClass(value: number | string): string {
    const status = toBookingStatusValue(value);
    switch (status) {
      case 0:
      case 6:
      case 11:
        return 'status-pending';
      case 1:
      case 2:
      case 3:
      case 4:
      case 5:
        return 'status-active';
      case 7:
        return 'status-completed';
      case 8:
      case 9:
      case 12:
        return 'status-rejected';
      default:
        return 'status-inactive';
    }
  }

  onClose(updated = false): void {
    this.dialogRef.close(updated || this.hasUpdates);
  }
}


