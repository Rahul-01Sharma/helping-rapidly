const fs = require('fs');
const file = 'src/app/modules/dashboard/pages/dashboard/dashboard.html';
let content = fs.readFileSync(file, 'utf8');
content = content.replace('<div class="hero-actions">', '<div class="hero-actions -mt-6">');

const menuSearch = `<button mat-menu-item (click)="setDateRange('Custom')">Custom Range...</button>
      </mat-menu>`;
const menuReplace = `<button mat-menu-item [matMenuTriggerFor]="calendarMenu">Custom Range...</button>
      </mat-menu>

      <mat-menu #calendarMenu="matMenu">
        <div (click)="$event.stopPropagation()">
          <app-date-range-picker (rangeChange)="onDateRangeChange($event)" />
        </div>
      </mat-menu>`;
content = content.replace(menuSearch, menuReplace);

content = content.replace(/<app-date-range-picker \(rangeChange\)="onDateRangeChange\(\$event\)" \/>\r?\n\s*/, "");

fs.writeFileSync(file, content);
console.log('done');
