import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { AiChatbotApiService } from '../../../services/api-services';
import { ToastService } from '../../../services/toast.service';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-chatbot-session-details-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule, RouterModule,
    MatProgressSpinnerModule, FormsModule, ReactiveFormsModule
  ],
  templateUrl: './chatbot-session-details-dialog.html',
  styleUrls: ['./chatbot-session-details-dialog.scss']
})
export class ChatbotSessionDetailsDialog implements OnInit {
  dialogRef = inject(MatDialogRef<ChatbotSessionDetailsDialog>);
  data = inject(MAT_DIALOG_DATA) as { sessionId: string; isViewMode: boolean };
  apiService = inject(AiChatbotApiService);
  toastService = inject(ToastService);
  fb = inject(FormBuilder);

  isLoading = signal(true);
  sessionDetails = signal<any>(null);
  
  editForm!: FormGroup;

  ngOnInit() {
    this.initForm();
    this.loadDetails();
  }

  initForm() {
    this.editForm = this.fb.group({
      status: ['', Validators.required],
      priority: [''],
      department: [''],
      assignedEmployeeId: [''],
      tags: [''],
      internalNotes: [''],
      escalationReason: ['']
    });
  }

    async loadDetails() {
    this.isLoading.set(true);
    try {
      const res: any = await this.apiService.getSessionDetails(this.data.sessionId);
      if (res) {
        this.sessionDetails.set(res);
        if (!this.data.isViewMode) {
          this.editForm.patchValue({
            status: res.status,
            priority: res.priority,
            department: res.department,
            assignedEmployeeId: res.assignedEmployeeId,
            tags: res.tags,
            internalNotes: res.internalNotes,
            escalationReason: res.escalationReason
          });
        }
      } else {
        this.toastService.error('Failed to load details');
        this.dialogRef.close();
      }
    } catch (e: any) {
      this.toastService.error(e.message || 'Error loading details');
      this.dialogRef.close();
    } finally {
      this.isLoading.set(false);
    }
  }

    async save() {
    if (this.editForm.invalid) return;
    this.isLoading.set(true);
    try {
      const payload = {
        sessionId: this.data.sessionId,
        ...this.editForm.value
      };
      const res: any = await this.apiService.updateSession(this.data.sessionId, payload);
      this.toastService.success('Session updated successfully');
      this.dialogRef.close(true);
    } catch (e: any) {
      this.toastService.error(e.message || 'Error updating session');
    } finally {
      this.isLoading.set(false);
    }
  }

  close() {
    this.dialogRef.close();
  }

  getStatusColor(statusId: number): string {
    switch(statusId) {
      case 1: return '#e3f2fd'; // Active
      case 2: return '#e8f5e9'; // Resolved
      case 3: return '#ffebee'; // Escalated
      case 4: return '#f5f5f5'; // Abandoned
      case 5: return '#fff3e0'; // New
      case 6: return '#e3f2fd'; // InProgress
      case 7: return '#fff8e1'; // WaitingForCustomer
      case 8: return '#f5f5f5'; // Closed
      default: return '#f5f5f5';
    }
  }
  
  getStatusText(statusId: number): string {
    switch(statusId) {
      case 1: return 'Active';
      case 2: return 'Resolved';
      case 3: return 'Escalated';
      case 4: return 'Abandoned';
      case 5: return 'New';
      case 6: return 'In Progress';
      case 7: return 'Waiting for Customer';
      case 8: return 'Closed';
      default: return 'Unknown';
    }
  }
}




