import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../sidebar/sidebar';
import { Header } from '../header/header';
import { Footer } from '../footer/footer';
import { Breadcrumb } from '../breadcrumb/breadcrumb';
import { NavigationState } from '../../core/state/navigation.state';
import { enableIconOnlyButtons, enableHeaderButtonLabels } from '../../shared/utils/icon-only-buttons.util';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, Sidebar, Header, Footer, Breadcrumb],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  navState = inject(NavigationState);

  constructor() {
    // <= 350px: every page's icon+text buttons become icon-only with a tooltip (see styles.scss).
    enableIconOnlyButtons(350);
    // <= 640px (phones): page-header buttons (Export Excel / Export PDF / Add New) are icon-only; this adds their tooltip.
    enableHeaderButtonLabels(640);
  }
}