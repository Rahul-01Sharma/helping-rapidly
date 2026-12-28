import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { DatePipe } from '@angular/common';
import { NotificationService, AppNotification } from '../../core/state/notification.state';

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, MatListModule, DatePipe],
  templateUrl: './notification-panel.html',
  styleUrl: './notification-panel.scss',
})
export class NotificationPanel {
  notificationService = inject(NotificationService);
  private router = inject(Router);
  isOpen = false;

  toggle(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.notificationService.loadNotifications();
    }
  }

  close(): void {
    this.isOpen = false;
  }

  getIcon(type: string): string {
    switch (type) {
      case 'error': return 'error';
      case 'warning': return 'warning';
      case 'success': return 'check_circle';
      default: return 'info';
    }
  }

  onNotificationClick(n: AppNotification): void {
    if (!n.read) {
      this.notificationService.markAsRead(n.id);
    }
    
    this.close();

    const refType = n.referenceType?.toLowerCase() || '';

    if (refType.includes('booking') && n.referenceId) {
      this.router.navigate(['/booking-management'], { queryParams: { openBookingId: n.referenceId } });
    } else if (refType.includes('chat') && n.referenceId) {
      this.router.navigate(['/chat'], { queryParams: { userId: n.referenceId } });
    } else if (refType.includes('complaint') && n.referenceId) {
      this.router.navigate(['/complaint-management'], { queryParams: { openComplaintId: n.referenceId } });
    } else if (refType.includes('support') && n.referenceId) {
      this.router.navigate(['/support/tickets'], { queryParams: { openTicketId: n.referenceId } });
    } else if (n.link) {
      this.router.navigateByUrl(n.link);
    }
  }

  onClearAll(): void {
    this.notificationService.clearAll();
  }
}
