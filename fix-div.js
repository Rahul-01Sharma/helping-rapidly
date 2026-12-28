const fs = require('fs');
const path = 'src/app/modules/employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(path, 'utf8');

html = html.replace('          </div>\\r\\n        </mat-tab>', '          </div>\\n          </div>\\n        </mat-tab>');
html = html.replace('          </div>\\n        </mat-tab>', '          </div>\\n          </div>\\n        </mat-tab>');

fs.writeFileSync(path, html);
