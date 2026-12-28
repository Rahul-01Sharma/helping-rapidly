const fs = require('fs');
const glob = require('fs').readdirSync;
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if (file.endsWith('dialog.ts')) results.push(file);
        }
    });
    return results;
}

const files = walk('src/app/modules');
let count = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');

  // Must have an inline template
  if (!content.includes('template: ')) continue;
  
  // Must look like a standard mat-dialog
  if (!content.includes('<mat-dialog-content') || !content.includes('<h2 ') || !content.includes('<form ')) {
      continue;
  }
  
  if (content.includes('FormDialogShellComponent')) {
      continue;
  }

  // Regex to parse the title STRICTLY
  const titleRegex = /<h2[^>]*mat-dialog-title[^>]*>([\s\S]*?)<\/h2>/;
  const titleMatch = content.match(titleRegex);
  if (!titleMatch) continue; // SKIP IF IT DOESNT MATCH MAT-DIALOG-TITLE STRICTLY

  console.log('Migrating ' + file);

  // Add import
  content = content.replace(
    "import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';",
    "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';"
  );
  content = content.replace(
    "MatDialogModule, MatButtonModule,",
    "MatButtonModule, FormDialogShellComponent,"
  );
  content = content.replace(
    "MatButtonModule, MatDialogModule,",
    "MatButtonModule, FormDialogShellComponent,"
  );
  
  if (!content.includes('FormDialogShellComponent')) {
    content = content.replace(
      "import { CommonModule } from '@angular/common';",
      "import { CommonModule } from '@angular/common';\nimport { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';"
    );
  }

  let titleAttr = 'title="Dialog"';
  let titleStr = titleMatch[1].trim();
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

  const formRegex = /<form[^>]*\[formGroup\]="([^"]+)"[^>]*(\(ngSubmit\)="([^"]+)")?[^>]*>/;
  const formMatch = content.match(formRegex);
  let formGroup = 'form';
  let submitAction = 'onSubmit()';
  if (formMatch) {
      formGroup = formMatch[1];
      if (formMatch[3]) submitAction = formMatch[3];
  }

  // Build new template
  const newLines = [
    '    <form [formGroup]="' + formGroup + '">',
    '      <app-form-dialog-shell ',
    '        ' + titleAttr + ',',
    '        [disabled]="' + formGroup + '.invalid"',
    '        (submit)="' + submitAction + '">',
    '        ' + innerFields,
    '      </app-form-dialog-shell>',
    '    </form>'
  ];
  
  // Remove comma
  newLines[2] = '        ' + titleAttr;

  const newTemplate = newLines.join('\n');

  // Replace old template
  content = content.replace(/template:\s*[\s\S]*?/m, 'template: ' + String.fromCharCode(96) + '\n' + newTemplate + '\n' + String.fromCharCode(96));

  fs.writeFileSync(file, content);
  count++;
}

console.log('Migrated ' + count + ' inline dialogs safely.');
