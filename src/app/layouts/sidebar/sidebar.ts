import { Component, HostListener, inject, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { NavigationState, NavItem } from '../../core/state/navigation.state';
import { PermissionService } from '../../core/permissions/permission.service';
import { PermissionAction } from '../../core/enums/app.enums';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatListModule, MatTooltipModule, MatButtonModule, NgTemplateOutlet],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  navState = inject(NavigationState);
  permissionService = inject(PermissionService);
  private router = inject(Router);
  /** The icon-only (collapsed) rail only exists on desktop; the mobile drawer is always full width. */
  collapsed = computed(() => this.navState.sidebarCollapsed() && !this.navState.isMobile());

  /** Flyout listing a group's sub-pages while the sidebar is collapsed to its icon rail. */
  flyout = signal<{ item: NavItem; top: number } | null>(null);
  private flyoutTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Close the mobile drawer / flyout after every navigation.
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        this.navState.closeMobileNav();
        this.closeFlyout();
      });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.navState.mobileNavOpen()) this.navState.closeMobileNav();
    this.closeFlyout();
  }

  openFlyout(item: NavItem, anchor: EventTarget | null): void {
    this.cancelFlyoutClose();
    if (!this.collapsed() || !item.children?.length || !(anchor instanceof HTMLElement)) return;
    const rect = anchor.getBoundingClientRect();
    // Rough panel height (header + rows) so the panel never runs off the bottom of the screen.
    const estimated = 52 + item.children.length * 42;
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - estimated - 8));
    this.flyout.set({ item, top });
  }

  scheduleFlyoutClose(): void {
    this.cancelFlyoutClose();
    this.flyoutTimer = setTimeout(() => this.flyout.set(null), 180);
  }

  cancelFlyoutClose(): void {
    if (this.flyoutTimer) {
      clearTimeout(this.flyoutTimer);
      this.flyoutTimer = null;
    }
  }

  closeFlyout(): void {
    this.cancelFlyoutClose();
    this.flyout.set(null);
  }

  expandedMenus = new Set<string>();

  navItems: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    {
      label: 'User Management',
      icon: 'people',
      route: '',
      children: [
        { label: 'All Users', icon: 'group', route: '/users' },
        { label: 'Customers', icon: 'person', route: '/customers' },
        { label: 'Workers', icon: 'engineering', route: '/workers' },
        { label: 'Employees', icon: 'badge', route: '/employees' },
      ]
    },
    {
      label: 'Service Management',
      icon: 'miscellaneous_services',
      route: '',
      children: [
        { label: 'Service Categories', icon: 'category', route: '/service-categories' },
        { label: 'Sub Categories', icon: 'account_tree', route: '/sub-categories' },
        { label: 'Service Types', icon: 'list_alt', route: '/service-types' },
        { label: 'Service Charge Sheets', icon: 'receipt_long', route: '/service-charge-sheets' },
        { label: 'Services', icon: 'build_circle', route: '/services' },
        { label: 'Worker Skills', icon: 'psychology', route: '/worker-skills' },
      ]
    },
    { label: 'Booking Management', icon: 'event_note', route: '/bookings' },
    { label: 'Dispatch Management', icon: 'hub', route: '/dispatch' },
    { label: 'Product Catalog', icon: 'category', route: '/product-catalog' },
    { label: 'Products & Stock', icon: 'inventory', route: '/inventory' },
    { label: 'Suppliers', icon: 'local_shipping', route: '/suppliers' },
    { label: 'Supplier Requests', icon: 'receipt_long', route: '/supplier-requests' },
    {
      label: 'Finance Management',
      icon: 'account_balance',
      route: '',
      children: [
        { label: 'Finance', icon: 'trending_up', route: '/finance' },
        { label: 'Refunds', icon: 'currency_exchange', route: '/refunds' },
        { label: 'Payroll', icon: 'payments', route: '/payroll' },
        { label: 'AMC & Membership', icon: 'card_membership', route: '/amc' },
      ]
    },
    {
      label: 'Support',
      icon: 'support_agent',
      route: '',
      children: [
        { label: 'Support Tickets', icon: 'confirmation_number', route: '/support-tickets' },
        { label: 'Complaints', icon: 'report', route: '/complaints' },
      ]
    },
    { label: 'Reviews & Ratings', icon: 'star', route: '/reviews' },
    { label: 'Offers & Coupons', icon: 'local_offer', route: '/offers' },
    { label: 'Service Zones', icon: 'map', route: '/service-zones' },
    { label: 'Roles & Permissions', icon: 'admin_panel_settings', route: '/roles' },
    { label: 'Quality Assurance', icon: 'fact_check', route: '/quality-assurance' },
    { label: 'Trust & Safety', icon: 'verified_user', route: '/trust-safety' },
    { label: 'Notifications', icon: 'notifications', route: '/notifications' },
    { label: 'Chat', icon: 'chat', route: '/chat' },
    { label: 'Reports & Analytics', icon: 'bar_chart', route: '/reports' },
    {
      label: 'AI Analytics',
      icon: 'psychology',
      route: '',
      children: [
        { label: 'AI Analyst', icon: 'insights', route: '/ai-analytics' },
        { label: 'AI Chatbot', icon: 'smart_toy', route: '/ai-chatbot' },
      ]
    },
    { label: 'Command Center', icon: 'monitoring', route: '/command-center' },
    { label: 'Cluster Management', icon: 'hub', route: '/clusters' },
    { label: 'Security', icon: 'security', route: '/security' },
    { label: 'Settings', icon: 'settings', route: '/settings' },
  ];

  get filteredNavItems(): NavItem[] {
    return this.navItems
      .map(item => {
        if (item.children) {
          const filteredChildren = item.children.filter(
            (child, index, children) =>
              this.isItemVisible(child) &&
              children.findIndex(candidate => candidate.route === child.route) === index,
          );
          return { ...item, children: filteredChildren.length > 0 ? filteredChildren : undefined };
        }
        return item;
      })
      .filter(item => {
        if (item.children) {
          return true; // It has children, so group is visible
        }
        return this.isItemVisible(item);
      }) as NavItem[];
  }

  isGroupActive(item: NavItem): boolean {
    if (!item.children) return false;
    return item.children.some(child => this.router.url.startsWith(child.route));
  }

  isItemVisible(item: NavItem): boolean {
    // For all roles, dynamically match permissions map
    const moduleMap: { [key: string]: string } = {
      'Dashboard': 'dashboard',
      'User Management': 'users',
      'All Users': 'users',
      'Employees': 'users',
      'Workers': 'workers',
      'Customers': 'customers',
      'Service Management': 'servicescatalog',
      'Service Categories': 'servicescatalog',
      'Sub Categories': 'servicescatalog',
      'Service Types': 'servicescatalog',
      'Service Charge Sheets': 'servicescatalog',
      'Services': 'servicescatalog',
      'Worker Skills': 'workers',
      'Booking Management': 'bookings',
      'Dispatch Management': 'dispatch',
      'Product Catalog': 'servicescatalog',
      'Products & Stock': 'inventory',
      'Suppliers': 'suppliers',
        'Reviews & Ratings': 'reviews',
      'Supplier Requests': 'inventory',
      'Finance Management': 'finance',
      'Finance': 'finance',
      'Payroll': 'payroll',
      'AMC & Membership': 'amc',
      'Complaints': 'complaints',
      'Support Tickets': 'support',
        'Support': 'support',
      
      'Offers & Coupons': 'offers',
      'Service Zones': 'service-zones',
      'Roles & Permissions': 'roles',
      'Quality Assurance': 'quality',
      'Trust & Safety': 'trust-safety',
      'Notifications': 'dashboard',
      'Chat': 'dashboard',
      'Reports & Analytics': 'reports',
      'AI Analyst': 'analytics',
      'AI Chatbot': 'chatbot',
      'Command Center': 'command-center',
      'Cluster Management': 'system',
      'Security': 'security',
      'Settings': 'config'
    };

    if (item.label === 'Dashboard' || item.label === 'Chat') {
      return true; // Dashboard and Chat are visible by default
    }

    if (item.children) {
      // Group is visible if any child is visible
      return item.children.some(child => this.isItemVisible(child));
    }

    const moduleName = moduleMap[item.label];
    if (moduleName) {
      const hasBaseAccess = (mod: string): boolean => {
        return this.permissionService.hasPermission(mod, PermissionAction.VIEW) || 
               this.permissionService.hasPermission(mod, PermissionAction.EDIT) || 
               this.permissionService.hasPermission(mod, PermissionAction.CREATE) || 
               this.permissionService.hasPermission(mod, PermissionAction.DELETE);
      };

      if (moduleName === 'locations' || moduleName === 'service-zones') {
        return hasBaseAccess(moduleName) || 
               hasBaseAccess('operations') || 
               hasBaseAccess('stateoperations') || 
               hasBaseAccess('regionaloperations') || 
               hasBaseAccess('districtoperations');
      }

      if (item.label === 'Cluster Management') {
        return this.permissionService.hasPermission('system', 'manage' as PermissionAction);
      }

      if (moduleName === 'customers') {
        return hasBaseAccess(moduleName) || 
               hasBaseAccess('operations') || 
               hasBaseAccess('stateoperations') || 
               hasBaseAccess('regionaloperations') || 
               hasBaseAccess('districtoperations') ||
               hasBaseAccess('users') ||
               hasBaseAccess('bookings');
      }

      if (moduleName === 'workers') {
        return hasBaseAccess(moduleName) || 
               hasBaseAccess('operations') || 
               hasBaseAccess('stateoperations') || 
               hasBaseAccess('regionaloperations') || 
               hasBaseAccess('districtoperations') ||
               hasBaseAccess('users') ||
               hasBaseAccess('bookings');
      }

      return hasBaseAccess(moduleName);
    }
    
    return false;
  }

  toggleSidebar(): void {
    if (this.navState.isMobile()) {
      this.navState.closeMobileNav();
    } else {
      this.navState.toggleSidebar();
    }
  }

  toggleMenu(label: string): void {
    if (this.expandedMenus.has(label)) {
      this.expandedMenus.delete(label);
    } else {
      this.expandedMenus.add(label);
    }
  }

  isExpanded(label: string): boolean {
    return this.expandedMenus.has(label);
  }

  isMenuOpen(item: NavItem): boolean {
    return this.isExpanded(item.label) || this.isGroupActive(item);
  }
}





