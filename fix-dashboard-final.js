const fs = require('fs');

const tsPath = 'src/app/modules/dashboard/pages/dashboard/dashboard.ts';
let ts = fs.readFileSync(tsPath, 'utf8');

ts = `import { ToastService } from '../../../../services/toast.service';
import { ChartDialog } from '../../../../shared/dialogs/chart-dialog/chart-dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
` + ts;

ts = ts.replace(/MatMenuModule,/, 'MatMenuModule, MatDividerModule, MatProgressSpinnerModule,');

fs.writeFileSync(tsPath, ts);
