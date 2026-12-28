const fs = require('fs');
const files = [
  'src/app/modules/amc-management/dialogs/amc-form-dialog.ts',
  'src/app/modules/finance-management/dialogs/finance-form-dialog.ts',
  'src/app/modules/payroll-management/dialogs/payroll-form-dialog.ts'
];
for(const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/, '');
  content = content.replace(/<mat-dialog-content[^>]*>/, '<app-form-dialog-shell title="Dialog" [disabled]="form.invalid" (submit)="onSubmit()">');
  content = content.replace(/<\/mat-dialog-content>/, '</app-form-dialog-shell>');
  content = content.replace(/<div mat-dialog-actions[\s\S]*?<\/div>/, '');
  
  content = content.replace("import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';", "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';\nimport { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';");
  content = content.replace("MatButtonModule, MatDialogModule,", "MatButtonModule, FormDialogShellComponent,");
  content = content.replace("MatDialogModule, MatButtonModule,", "MatButtonModule, FormDialogShellComponent,");
  fs.writeFileSync(file, content);
}
