import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupportTicketService } from '../../services/support-ticket.service';
import { finalize } from 'rxjs/operators';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TicketDetailsComponent } from './ticket-details.component';

@Component({
  selector: 'app-support-tickets',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './support-tickets.component.html',
  styleUrls: ['./support-tickets.component.scss']
})
export class SupportTicketsComponent implements OnInit {
  readonly tickets = signal<any[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  constructor(
    private supportTickets: SupportTicketService,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.supportTickets.getAll().pipe(
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: (res) => {
        this.tickets.set(this.extractTickets(res));
      },
      error: (err) => {
        console.error('Failed to load tickets', err);
        this.tickets.set([]);
        this.errorMessage.set('Support tickets could not be loaded. Please try again.');
      }
    });
  }

  private extractTickets(response: any): any[] {
    const candidates = [
      response,
      response?.data,
      response?.items,
      response?.results,
      response?.records,
      response?.data?.data,
      response?.data?.items,
      response?.data?.results,
      response?.data?.records,
    ];

    return candidates.find(Array.isArray) ?? [];
  }

  assignToMe(ticketId: string) {
    this.supportTickets.assign(ticketId).subscribe(() => {
      this.loadTickets();
    });
  }

  approveCancellation(ticketId: string) {
    this.supportTickets.approveCancellation(ticketId, 'Approved by admin').subscribe(() => {
      this.loadTickets();
    });
  }

  openDetails(ticketId: string): void {
    const dialogRef = this.dialog.open(TicketDetailsComponent, {
      data: { ticketId },
      width: '1100px',
      maxWidth: '96vw',
      maxHeight: '92vh',
      autoFocus: false,
      restoreFocus: true,
      panelClass: 'support-ticket-dialog',
    });

    dialogRef.afterClosed().subscribe((changed) => {
      if (changed) this.loadTickets();
    });
  }
}

