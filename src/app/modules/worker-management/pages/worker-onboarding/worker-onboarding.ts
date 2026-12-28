import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { API_ENDPOINTS, API_URL } from '../../../../core/api/api-endpoints';

@Component({
  selector: 'app-worker-onboarding',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatFormFieldModule, MatInputModule,
    MatCheckboxModule, MatRadioModule
  ],
  templateUrl: './worker-onboarding.html',
  styleUrl: './worker-onboarding.scss'
})
export class WorkerOnboarding implements OnInit {
  private http = inject(HttpClient);
  private config = inject(APP_CONFIG);
  private router = inject(Router);

  currentStep = signal(1);
  isLoading = signal(false);
  workerId = signal<string | null>(null);
  workerCode = signal<string>('');

  // Step 1: OTP
  phoneNumber = '';
  otpCode = '';
  firstName = '';
  lastName = '';
  email = '';
  primaryServiceCategoryId = '00000000-0000-0000-0000-000000000000'; // Placeholder Category
  otpSent = signal(false);
  otpVerified = signal(false);
  otpVal = 0; // Seeder OTP display

  // Step 2: Selfie
  selfieFile: File | null = null;
  selfiePreview = '';

  // Step 3: Aadhaar
  aadhaarFrontFile: File | null = null;
  aadhaarBackFile: File | null = null;
  aadhaarFrontPreview = '';
  aadhaarBackPreview = '';
  aadhaarOcrResult = signal<any>(null);

  // Step 4: PAN
  panFile: File | null = null;
  panPreview = '';
  panOcrResult = signal<any>(null);

  // Step 5: Bank
  bankFile: File | null = null;
  bankPreview = '';
  bankOcrResult = signal<any>(null);

  // Step 6: Police Verification
  policeCertNo = '';
  policeIssueDate = '';
  policeExpiryDate = '';
  policeFile: File | null = null;

  // Step 7: Experience (Optional)
  expCompanyName = '';
  expTitle = '';
  expFile: File | null = null;

  // Step 8: Medical
  isMedicallyFit = 'YES';
  medicalFile: File | null = null;
  acceptedMedicalDeclaration = false;

  // Step 9: Insurance
  wouldPurchaseInsurance = 'NO';
  insPolicyNumber = '';
  insProvider = '';
  insCoverage = 100000;
  insPremium = 1200;
  acceptedNoInsuranceDeclaration = false;

  // Step 11: Declarations
  acceptedCorrectInfo = false;
  acceptedFalseDocumentClause = false;
  acceptedTemporaryPartnerClause = false;
  acceptedCompanyPolicies = false;
  fileErrors: Record<string, string> = {};

  ngOnInit(): void {
    const savedId = localStorage.getItem('onboarding_worker_id');
    if (savedId) {
      this.workerId.set(savedId);
      this.currentStep.set(2);
      this.loadOnboardingStatus();
    }
  }

  loadOnboardingStatus(): void {
    const workerId = this.workerId();
    if (!workerId) return;
    this.http.get<any>(`${this.config.apiBaseUrl}${API_ENDPOINTS.ADMIN_WORKER_VERIFICATION.STATUS(workerId)}`)
      .subscribe({
        next: (res) => {
          if (res.succeeded && res.data) {
            const status = res.data.onboardingStatusValue;
            this.workerCode.set(res.data.workerCode);
            // Auto route to corresponding step based on status
            if (status === 1) this.currentStep.set(2); // OTPVerified
            else if (status === 2) this.currentStep.set(3); // DocumentsPending
            else if (status === 5) this.currentStep.set(11); // DeclarationPending
            else if (status === 3) {
              alert('Your profile is currently under review by admin.');
              this.router.navigate(['/auth/login']);
            }
          }
        }
      });
  }

  // Step 1 Actions
  sendOtp(): void {
    if (!this.phoneNumber) return;
    this.isLoading.set(true);
    // Mimic requesting OTP via our API
    const payload = { phoneNumber: this.phoneNumber, isCustomer: false };
    this.http.post<any>(`${this.config.apiBaseUrl}/Identity/user/send-worker-otp`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          this.otpSent.set(true);
          this.otpVal = res.otp || 123456;
          alert(`OTP Sent! (For testing, OTP code is: ${this.otpVal})`);
        },
        error: () => {
          this.isLoading.set(false);
          alert('Failed to send OTP.');
        }
      });
  }

  verifyOtp(): void {
    if (!this.otpCode) return;
    this.isLoading.set(true);
    const payload = {
      phoneNumber: this.phoneNumber,
      otpCode: this.otpCode,
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.email,
      primaryServiceCategoryId: this.primaryServiceCategoryId
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/otp-verify`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.workerId.set(res.data);
            localStorage.setItem('onboarding_worker_id', res.data);
            this.otpVerified.set(true);
            this.currentStep.set(2);
          } else {
            alert(res.messages?.join(', ') || 'Verification failed.');
          }
        },
        error: () => {
          this.isLoading.set(false);
          alert('Error during verification.');
        }
      });
  }

  // File Upload Handlers
  onFileSelect(event: any, type: string): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.fileErrors[type] = '';
    if (file.size > 5 * 1024 * 1024) {
      this.fileErrors[type] = 'File must be 5 MB or smaller.';
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e: any) => {
      if (type === 'selfie') { this.selfieFile = file; this.selfiePreview = e.target.result; }
      else if (type === 'aadhaar_front') { this.aadhaarFrontFile = file; this.aadhaarFrontPreview = e.target.result; }
      else if (type === 'aadhaar_back') { this.aadhaarBackFile = file; this.aadhaarBackPreview = e.target.result; }
      else if (type === 'pan') { this.panFile = file; this.panPreview = e.target.result; }
      else if (type === 'bank') { this.bankFile = file; this.bankPreview = e.target.result; }
      else if (type === 'police') { this.policeFile = file; }
      else if (type === 'exp') { this.expFile = file; }
      else if (type === 'medical') { this.medicalFile = file; }
    };
    reader.readAsDataURL(file);
  }

  // Step 2 Action
  submitSelfie(): void {
    if (!this.selfieFile || !this.workerId()) return;
    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('selfieFile', this.selfieFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/selfie`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(3);
          } else {
            alert(res.messages?.join(', ') || 'Upload failed');
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 3 Action (Aadhaar OCR)
  submitAadhaar(): void {
    if (!this.aadhaarFrontFile || !this.aadhaarBackFile || !this.workerId()) return;
    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('frontFile', this.aadhaarFrontFile);
    formData.append('backFile', this.aadhaarBackFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/aadhaar`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.aadhaarOcrResult.set(res.data);
            this.currentStep.set(4);
          } else {
            alert(res.messages?.join(', ') || 'Aadhaar OCR upload failed');
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 4 Action (PAN OCR)
  submitPan(): void {
    if (!this.panFile || !this.workerId()) return;
    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('panFile', this.panFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/pan`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.panOcrResult.set(res.data);
            this.currentStep.set(5);
          } else {
            alert(res.messages?.join(', ') || 'PAN OCR upload failed');
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 5 Action (Bank OCR)
  submitBank(): void {
    if (!this.bankFile || !this.workerId()) return;
    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('bankFile', this.bankFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/bank`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.bankOcrResult.set(res.data);
            this.currentStep.set(6);
          } else {
            alert(res.messages?.join(', ') || 'Bank OCR upload failed');
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 6 Action: Police
  submitPolice(): void {
    if (!this.policeFile || !this.policeCertNo || !this.workerId()) return;
    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('certificateNumber', this.policeCertNo);
    formData.append('issueDate', this.policeIssueDate);
    formData.append('expiryDate', this.policeExpiryDate);
    formData.append('certificateFile', this.policeFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/police`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(7);
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 7 Action: Experience
  submitExperience(): void {
    if (!this.workerId()) return;
    // Skip if optional files not uploaded
    if (!this.expFile) {
      this.currentStep.set(8);
      return;
    }

    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('companyName', this.expCompanyName);
    formData.append('title', this.expTitle);
    formData.append('experienceFile', this.expFile);

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/experience`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(8);
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 8 Action: Medical
  submitMedical(): void {
    if (!this.workerId()) return;
    if (this.isMedicallyFit === 'NO') {
      alert('You cannot continue onboarding if you declare you are not medically fit.');
      return;
    }
    if (!this.acceptedMedicalDeclaration) {
      alert('You must accept the medical fitness declaration.');
      return;
    }

    this.isLoading.set(true);
    const formData = new FormData();
    formData.append('workerId', this.workerId()!);
    formData.append('isFit', 'true');
    formData.append('acceptedDeclaration', 'true');
    if (this.medicalFile) {
      formData.append('certificateFile', this.medicalFile);
    }

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/medical`, formData)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(9);
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 9 Action: Insurance
  submitInsurance(): void {
    if (!this.workerId()) return;

    if (this.wouldPurchaseInsurance === 'NO' && !this.acceptedNoInsuranceDeclaration) {
      alert('Please check the waiver box to confirm liability agreement.');
      return;
    }

    this.isLoading.set(true);
    const payload = {
      workerId: this.workerId(),
      wouldPurchase: this.wouldPurchaseInsurance === 'YES',
      policyNumber: this.wouldPurchaseInsurance === 'YES' ? 'INS-' + Math.floor(Math.random() * 900000 + 100000) : null,
      provider: this.wouldPurchaseInsurance === 'YES' ? 'Care Health Insurance' : null,
      coverageAmount: this.wouldPurchaseInsurance === 'YES' ? this.insCoverage : null,
      premium: this.wouldPurchaseInsurance === 'YES' ? this.insPremium : null,
      acceptedNoInsuranceDeclaration: this.wouldPurchaseInsurance === 'NO'
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/insurance`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(10);
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 10 Action: Confirm Review details
  confirmReview(): void {
    if (!this.workerId()) return;
    this.isLoading.set(true);
    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/confirm`, { workerId: this.workerId() })
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            this.currentStep.set(11);
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }

  // Step 11 Action: Submit Onboarding & declarations
  submitDeclarations(): void {
    if (!this.workerId()) return;

    if (!this.acceptedCorrectInfo || !this.acceptedFalseDocumentClause ||
        !this.acceptedTemporaryPartnerClause || !this.acceptedCompanyPolicies) {
      alert('You must accept all declarations to proceed.');
      return;
    }

    this.isLoading.set(true);
    const payload = {
      workerId: this.workerId(),
      acceptedCorrectInfo: this.acceptedCorrectInfo,
      acceptedFalseDocumentClause: this.acceptedFalseDocumentClause,
      acceptedTemporaryPartnerClause: this.acceptedTemporaryPartnerClause,
      acceptedCompanyPolicies: this.acceptedCompanyPolicies
    };

    this.http.post<any>(`${this.config.apiBaseUrl}${API_URL.WORKER_ONBOARDING}/declare`, payload)
      .subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.succeeded) {
            alert('Your onboarding is submitted! Please await administrator verification.');
            localStorage.removeItem('onboarding_worker_id');
            this.router.navigate(['/auth/login']);
          } else {
            alert(res.messages?.join(', '));
          }
        },
        error: () => { this.isLoading.set(false); }
      });
  }
}
