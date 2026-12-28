import { Component, input, output } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-chart-card',
  standalone: true,
  imports: [MatCardModule, MatIconModule, MatMenuModule, MatButtonModule],
  templateUrl: './chart-card.html',
  styleUrl: './chart-card.scss',
})
export class ChartCard {
  title = input.required<string>();
  subtitle = input<string>('');
  loading = input<boolean>(false);
  showPan = input<boolean>(false);
  panActive = input<boolean>(false);

  download = output<void>();
  view = output<void>();
  refresh = output<void>();
  panToggle = output<void>();
}