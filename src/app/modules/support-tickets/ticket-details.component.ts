import { Component, Inject, OnInit, Optional, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupportTicketService } from '../../services/support-ticket.service';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';

interface TicketDetailsDialogData {
  ticketId: string;
}

@Component({
  selector: 'app-ticket-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ticket-details.component.html',
  styleUrls: ['./ticket-details.component.scss']
})
export class TicketDetailsComponent implements OnInit {
  ticketId: string = '';
  ticket: any = null;
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  newMessage: string = '';
  isInternalNote: boolean = false;
  isSending = false;
  private hasChanges = false;

  constructor(
    private supportTickets: SupportTicketService,
    @Optional() @Inject(MAT_DIALOG_DATA) private data: TicketDetailsDialogData | null,
    @Optional() private dialogRef: MatDialogRef<TicketDetailsComponent> | null,
  ) {}

  ngOnInit(): void {
    this.ticketId = this.data?.ticketId || '';
    if (this.ticketId) {
      this.loadTicketDetails();
    } else {
      this.isLoading.set(false);
      this.errorMessage.set('A ticket ID was not provided.');
    }
  }

  loadTicketDetails(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.supportTickets.getById(this.ticketId).pipe(
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: (res) => {
        this.ticket = res.data || res;
      },
      error: (err) => {
        console.error('Failed to load ticket details', err);
        this.ticket = null;
        this.errorMessage.set('Ticket details could not be loaded. Please try again.');
      }
    });
  }

  close(): void {
    this.dialogRef?.close(this.hasChanges);
  }

  updateStatus(status: number) {
    this.supportTickets.updateStatus(this.ticketId, status).subscribe(() => {
      this.hasChanges = true;
      this.loadTicketDetails();
    });
  }

  sendMessage() {
    if (!this.newMessage.trim()) return;
    
    this.isSending = true;
    const payload = {
      message: this.newMessage,
      isInternalNote: this.isInternalNote
    };

    this.supportTickets.addMessage(this.ticketId, payload.message, payload.isInternalNote).subscribe({
      next: () => {
        this.hasChanges = true;
        this.newMessage = '';
        this.isInternalNote = false;
        this.isSending = false;
        this.loadTicketDetails();
      },
      error: (err) => {
        console.error('Failed to send message', err);
        this.isSending = false;
      }
    });
  }
}
