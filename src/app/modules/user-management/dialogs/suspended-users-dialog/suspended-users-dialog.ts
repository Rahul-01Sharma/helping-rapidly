import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { UserResponse, UserService } from '../../../../services/user.service';
import { ToastService } from '../../../../services/toast.service';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-suspended-users-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule, MatButtonModule, MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './suspended-users-dialog.html',
  styleUrl: './suspended-users-dialog.scss',
})
export class SuspendedUsersDialog implements OnInit, OnDestroy {
  private userService = inject(UserService);
  private toast = inject(ToastService);
  private dialogRef = inject(MatDialogRef<SuspendedUsersDialog, boolean>);

  users = signal<UserResponse[]>([]);
  totalCount = signal(0);
  isLoading = signal(false);
  isLoadingMore = signal(false);
  activatingIds = signal<Set<string>>(new Set());
  search = signal('');

  /** True once at least one user was activated, so the page can refresh on close. */
  private changed = false;
  private pageNumber = 1;
  private search$ = new Subject<string>();
  private searchSub?: Subscription;

  ngOnInit(): void {
    this.searchSub = this.search$
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe(() => this.load(true));
    this.load(true);
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.search$.next(value.trim());
  }

  clearSearch(): void {
    this.onSearch('');
  }

  get hasMore(): boolean {
    return this.users().length < this.totalCount();
  }

  load(reset: boolean): void {
    if (reset) {
      this.pageNumber = 1;
      this.isLoading.set(true);
    } else {
      this.pageNumber++;
      this.isLoadingMore.set(true);
    }

    this.userService
      .getUsersWithQuery({
        pageNumber: this.pageNumber,
        pageSize: PAGE_SIZE,
        isActive: false,
        stringSearch: this.search().trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          const page = res.succeeded && res.data ? res.data.data : [];
          this.users.update((list) => (reset ? page : [...list, ...page]));
          this.totalCount.set(res.data?.totalCount ?? page.length);
          this.isLoading.set(false);
          this.isLoadingMore.set(false);
        },
        error: () => {
          this.toast.error('Suspended users could not be loaded.');
          this.isLoading.set(false);
          this.isLoadingMore.set(false);
        },
      });
  }

  isActivating(id: string): boolean {
    return this.activatingIds().has(id);
  }

  activate(user: UserResponse): void {
    if (this.isActivating(user.id)) return;
    this.activatingIds.update((s) => new Set(s).add(user.id));

    this.userService.setUserStatus(user.id, true).subscribe({
      next: (res) => {
        this.stopActivating(user.id);
        if (res.succeeded) {
          this.changed = true;
          this.users.update((list) => list.filter((u) => u.id !== user.id));
          this.totalCount.update((n) => Math.max(0, n - 1));
          this.toast.success(`${this.displayName(user)} is active again.`);
        } else {
          this.toast.error(res.messages?.join(', ') || 'Failed to activate user.');
        }
      },
      error: (err) => {
        this.stopActivating(user.id);
        this.toast.error(err.error?.messages?.join(', ') || 'Failed to activate user.');
      },
    });
  }

  private stopActivating(id: string): void {
    this.activatingIds.update((s) => {
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }

  displayName(user: UserResponse): string {
    return `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.userName || user.phoneNumber || 'Unnamed user';
  }

  initials(user: UserResponse): string {
    const parts = this.displayName(user).split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '?';
  }

  close(): void {
    this.dialogRef.close(this.changed);
  }
}
