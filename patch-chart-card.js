const fs = require('fs');
const path = 'src/app/shared/components/chart-card/chart-card.ts';
let code = fs.readFileSync(path, 'utf8');

code = code.replace(
  /export class ChartCard \{([^}]*)\}/,
  \export class ChartCard {
  title = input.required<string>();
  subtitle = input<string>('');
  loading = input<boolean>(false);

  @import('@angular/core').output onDownload = output<void>();
  onView = output<void>();
  onRefresh = output<void>();
}\
);
fs.writeFileSync(path, code);
