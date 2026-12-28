import { Component, inject } from '@angular/core';
import { Router, NavigationEnd, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs';

interface BreadcrumbItem {
  label: string;
  route: string;
}

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  templateUrl: './breadcrumb.html',
  styleUrl: './breadcrumb.scss',
})
export class Breadcrumb {
  private router = inject(Router);
  items: BreadcrumbItem[] = [];
  /** Create / edit pages have their own back arrow, so the trail is hidden there to save space. */
  hasOwnBackNav = false;

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((event) => {
      const navEvent = event as NavigationEnd;
      this.buildBreadcrumbs(navEvent.urlAfterRedirects);
    });
  }

  private buildBreadcrumbs(url: string): void {
    const path0 = url.split('?')[0].split('#')[0];
    this.hasOwnBackNav = /\/(create|edit)(\/|$)/i.test(path0);
    const segments = url.split('/').filter(s => s);
    this.items = [];
    let path = '';
    for (const segment of segments) {
      path += `/${segment}`;
      this.items.push({
        label: segment.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        route: path,
      });
    }
  }
}