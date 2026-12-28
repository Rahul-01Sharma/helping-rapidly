const fs = require('fs');
const path = 'src/app/modules/employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(path, 'utf8');

const orphanedHtml = \        <!-- Tab 3: Personal Details (Employees only) -->
        <mat-tab>
          <ng-template mat-tab-label>
            <mat-icon class="tab-icon">badge</mat-icon> Personal
          </ng-template>\;

html = html.replace(orphanedHtml, '');

fs.writeFileSync(path, html);
console.log('Fixed orphaned mat-tab');
