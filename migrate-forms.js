const fs = require('fs');

const files = [
  'src/app/modules/finance-management/dialogs/finance-form-dialog.ts',
  'src/app/modules/payroll-management/dialogs/payroll-form-dialog.ts'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');

  // Add import
  if (!content.includes('FormDialogShellComponent')) {
    content = content.replace(
      "import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';",
      "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';"
    );
    content = content.replace(
      "MatDialogModule, MatButtonModule,",
      "MatButtonModule, FormDialogShellComponent,"
    );
    content = content.replace(
      "import { CommonModule } from '@angular/common';",
      "import { CommonModule } from '@angular/common';\nimport { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';"
    );
  }

  // Regex to parse the title
  const titleRegex = /<h2[^>]*mat-dialog-title[^>]*>([\s\S]*?)<\/h2>/;
  const titleMatch = content.match(titleRegex);
  if (!titleMatch) {
    console.log('No title match in ' + file);
    continue;
  }
  let titleStr = titleMatch[1].trim();

  // Determine [title] vs title
  let titleAttr = '';
  if (titleStr.includes('{{') && titleStr.includes('}}')) {
    let expr = titleStr.replace('{{', '').replace('}}', '').trim();
    titleAttr = '[title]="' + expr + '"';
  } else {
    titleAttr = 'title="' + titleStr + '"';
  }

  // Extract inner form fields
  const contentRegex = /<mat-dialog-content[^>]*>([\s\S]*?)<\/mat-dialog-content>/;
  const contentMatch = content.match(contentRegex);
  if (!contentMatch) continue;
  let innerFields = contentMatch[1];

  // Build new template
  const newLines = [
    '    <form [formGroup]="form">',
    '      <app-form-dialog-shell ',
    '        ' + titleAttr + ',',
    '        [disabled]="form.invalid"',
    '        (submit)="onSubmit()">',
    '        ' + innerFields,
    '      </app-form-dialog-shell>',
    '    </form>'
  ];
  
  // Actually, remove the comma at the end of titleAttr
  newLines[2] = '        ' + titleAttr;

  const newTemplate = newLines.join('\n');

  // Replace old template
  content = content.replace(/template:\s*[\s\S]*?/m, 'template: ' + String.fromCharCode(96) + '\n' + newTemplate + '\n' + String.fromCharCode(96));

  fs.writeFileSync(file, content);
  console.log('Migrated ' + file);
}
