import { Component, inject, OnInit, OnDestroy, signal, computed, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeState } from '../../core/state/theme.state';
import { NotificationService } from '../../core/state/notification.state';
import { NavigationState } from '../../core/state/navigation.state';
import { ThemeMode } from '../../core/enums/app.enums';
import { ChatService, ChatUserDto } from '../../services/chat.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule, MatIconModule, MatButtonModule, MatMenuModule, MatBadgeModule,
    MatToolbarModule, MatInputModule, MatFormFieldModule, MatDividerModule,
    MatTooltipModule, FormsModule
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private router = inject(Router);
  private chatService = inject(ChatService);
  
  themeState = new ThemeState();
  notificationState = inject(NotificationService);
  navState = inject(NavigationState);
  cdr = inject(ChangeDetectorRef);
  currentUser = this.auth.currentUser;
  searchQuery = '';
  isRefreshing = this.navState.refreshing;

  chatUsers = signal<ChatUserDto[]>([]);
  unreadChatUsers = computed(() => this.chatUsers().filter(u => (u.unreadCount ?? 0) > 0));
  chatUnreadCount = computed(() => this.unreadChatUsers().reduce((sum, user) => sum + (user.unreadCount || 0), 0));
  
  private destroy$ = new Subject<void>();

  get themeIcon(): string {
    const mode = this.themeState.themeMode();
    switch (mode) {
      case ThemeMode.DARK: return 'dark_mode';
      case ThemeMode.SYSTEM: return 'brightness_auto';
      default: return 'light_mode';
    }
  }

  ngOnInit(): void {
    // Only connect if user is authenticated
    if (this.currentUser()) {
      this.chatService.startConnection();
      this.loadChatUsers();

      this.chatService.messageReceived$
        .pipe(takeUntil(this.destroy$))
        .subscribe((msg) => {
          if (msg) {
            this.loadChatUsers();
            this.cdr.detectChanges();
          }
        });

      this.chatService.chatRead$
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          this.loadChatUsers();
          this.cdr.detectChanges();
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadChatUsers(): void {
    this.chatService.getChatUsers().subscribe({
      next: (res) => {
        this.chatUsers.set(res || []);
        this.cdr.detectChanges();
      },
      error: () => {
        this.chatUsers.set([]);
        this.cdr.detectChanges();
      }
    });
  }

  openChatWithUser(user: ChatUserDto): void {
    this.router.navigate(['/chat'], { queryParams: { userId: user.userId } });
  }

  navigateToChat(): void {
    this.router.navigate(['/chat']);
  }

  toggleTheme(): void {
    const modes = [ThemeMode.LIGHT, ThemeMode.DARK, ThemeMode.SYSTEM];
    const current = modes.indexOf(this.themeState.themeMode());
    this.themeState.setTheme(modes[(current + 1) % modes.length]);
  }

  refreshPage(): void {
    if (this.isRefreshing()) return;
    this.navState.refreshPage();
    this.loadChatUsers();
  }

  onSearch(): void {
    if (this.searchQuery.trim()) {
      this.router.navigate(['/bookings'], { queryParams: { search: this.searchQuery.trim() } });
    }
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }

    markNotificationAsRead(event: Event, notification: any): void {
    event.stopPropagation();
    this.notificationState.markAsRead(notification.id);
    
    if (notification.referenceType === 'ChatMessage' && notification.senderId) {
      this.router.navigate(['/chat'], { queryParams: { userId: notification.senderId } });
    }
    
    this.cdr.detectChanges();
  }
}