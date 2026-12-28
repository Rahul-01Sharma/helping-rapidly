import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { NotificationApiService } from '../../services/api-services';
import { ChatService } from '../../services/chat.service';
import { QueryBuilder } from '../api/query-builder';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  timestamp: Date;
  link?: string;
  referenceId?: string;
  referenceType?: string;
  senderId?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private api = inject(NotificationApiService);
  private chatService = inject(ChatService);
  private readonly _notifications = signal<AppNotification[]>([]);
  private readonly _unreadCount = computed(() => this._notifications().filter(n => !n.read).length);
  private readonly _isLoading = signal(false);
  private pollInterval: ReturnType<typeof setInterval> | null = null;

  readonly notifications = computed(() => this._notifications());
  readonly unreadCount = computed(() => this._unreadCount());
  readonly isLoading = computed(() => this._isLoading());

    constructor() {
    this.loadNotifications();
    this.startPolling(60000); // Polling reduced to 60s as backup

    this.chatService.notificationReceived$.subscribe((data: any) => {
      const newNotif: AppNotification = {
        id: data.id,
        title: data.title,
        message: data.body,
        type: 'info',
        read: data.isRead,
        timestamp: new Date(data.createdOn),
        referenceId: data.referenceId,
        referenceType: data.referenceType,
        senderId: data.senderId
      };
      
      this._notifications.update(n => [newNotif, ...n]);
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  startPolling(intervalMs = 30000): void {
    this.stopPolling();
    this.pollInterval = setInterval(() => this.loadNotifications(), intervalMs);
  }

  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  async loadNotifications(): Promise<void> {
    this._isLoading.set(true);
    try {
      const query = QueryBuilder.create().withPage(1, 50).build();
      await this.api.loadAll(query);
      const items = this.api.items() as any[];
      if (items && items.length > 0) {
        this._notifications.set(items.map(n => ({
          id: n.id || n.Id,
          title: n.title || n.Title || n.subject || 'Notification',
          message: n.message || n.Message || n.body || n.Body || n.description || '',
          type: this.mapNotificationType(n.type || n.Type || n.severity || n.level || n.notificationType || n.NotificationType),
          read: n.isRead ?? n.IsRead ?? n.read ?? n.Read ?? false,
          timestamp: new Date(n.timestamp || n.Timestamp || n.createdAt || n.createdOn || n.CreatedOn || new Date()),
          link: n.link || n.actionUrl,
          referenceId: n.referenceId || n.ReferenceId,
          referenceType: n.referenceType || n.ReferenceType || n.notificationType || n.NotificationType
        })));
      }
    } catch {
    }
    this._isLoading.set(false);
  }

  addNotification(notification: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): void {
    const newNotification: AppNotification = {
      ...notification,
      id: crypto.randomUUID(),
      timestamp: new Date(),
      read: false,
    };
    this._notifications.update(n => [newNotification, ...n]);
  }

  async markAsRead(id: string): Promise<void> {
    this._notifications.update(n =>
      n.map(item => item.id === id ? { ...item, read: true } : item)
    );
    try {
      await this.api.markAsRead(id);
    } catch (e) {
      console.error('Failed to mark notification as read:', e);
      this._notifications.update(n =>
        n.map(item => item.id === id ? { ...item, read: false } : item)
      );
    }
  }

  async markAllAsRead(): Promise<void> {
    this._notifications.update(n => n.map(item => ({ ...item, read: true })));
    try {
      await this.api.markAllAsRead();
    } catch (e) {
      console.error('Failed to mark all notifications as read:', e);
      await this.loadNotifications();
    }
  }

  removeNotification(id: string): void {
    this._notifications.update(n => n.filter(item => item.id !== id));
  }

  clearAll(): void {
    this._notifications.set([]);
  }

  private mapNotificationType(type: string): AppNotification['type'] {
    const t = type?.toLowerCase();
    if (t === 'error' || t === 'critical' || t === 'danger') return 'error';
    if (t === 'warning' || t === 'warn' || t === 'alert') return 'warning';
    if (t === 'success' || t === 'completed') return 'success';
    return 'info';
  }
}


