import { Component, inject } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LoaderService } from '../../../core/state/loader.service';

@Component({
  selector: 'app-global-loader',
  standalone: true,
  imports: [MatProgressSpinnerModule],
  template: `
    @if (loader.isLoading()) {
      <div class="loader-overlay">
        <mat-spinner diameter="48" />
      </div>
    }
  `,
  styles: [`
    .loader-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(255, 255, 255, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
      backdrop-filter: blur(2px);
    }
    :host-context(.dark) .loader-overlay {
      background: rgba(0, 0, 0, 0.5);
    }
  `],
})
export class GlobalLoader {
  loader = inject(LoaderService);
}
