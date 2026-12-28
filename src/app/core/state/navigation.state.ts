import { Injectable, signal, computed } from '@angular/core';
import { UserRole } from '../enums/app.enums';

export interface NavItem {
  label: string;
  icon: string;
  route: string;
  permission?: UserRole[];
  badge?: string;
  children?: NavItem[];
}

@Injectable({ providedIn: 'root' })
export class NavigationState {
  /** Viewport below this width uses the off-canvas (drawer) navigation. Keep in sync with $rh-breakpoint-lg. */
  private static readonly MOBILE_QUERY = '(max-width: 1023.98px)';

  private readonly _sidebarCollapsed = signal<boolean>(this.getStoredSidebarState());
  readonly sidebarCollapsed = computed(() => this._sidebarCollapsed());

  private readonly _isMobile = signal<boolean>(false);
  private readonly _mobileNavOpen = signal<boolean>(false);
  /** True while the viewport is narrower than the desktop breakpoint. */
  readonly isMobile = this._isMobile.asReadonly();
  /** Whether the off-canvas sidebar is currently open (only meaningful when isMobile()). */
  readonly mobileNavOpen = this._mobileNavOpen.asReadonly();

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const mq = window.matchMedia(NavigationState.MOBILE_QUERY);
      this._isMobile.set(mq.matches);
      mq.addEventListener('change', (e) => {
        this._isMobile.set(e.matches);
        // Never leave the drawer "open" behind the scenes when resizing to desktop.
        if (!e.matches) this._mobileNavOpen.set(false);
      });
    }
  }

  private readonly _refreshTick = signal<number>(0);
  /** Increments every time the header refresh button is pressed; the layout re-creates the current page on change. */
  readonly refreshTick = this._refreshTick.asReadonly();

  private readonly _refreshing = signal<boolean>(false);
  /** True for a moment after a refresh; every refresh button uses it to spin its icon. */
  readonly refreshing = this._refreshing.asReadonly();

  refreshPage(): void {
    if (this._refreshing()) return;
    this._refreshing.set(true);
    this._refreshTick.update(v => v + 1);
    setTimeout(() => this._refreshing.set(false), 900);
  }

  toggleMobileNav(): void {
    this._mobileNavOpen.update(v => !v);
  }

  closeMobileNav(): void {
    this._mobileNavOpen.set(false);
  }

  toggleSidebar(): void {
    this._sidebarCollapsed.update(v => !v);
    localStorage.setItem('rh_sidebar_collapsed', String(this._sidebarCollapsed()));
  }

  setSidebarCollapsed(collapsed: boolean): void {
    this._sidebarCollapsed.set(collapsed);
    localStorage.setItem('rh_sidebar_collapsed', String(collapsed));
  }

  private getStoredSidebarState(): boolean {
    return localStorage.getItem('rh_sidebar_collapsed') === 'true';
  }
}