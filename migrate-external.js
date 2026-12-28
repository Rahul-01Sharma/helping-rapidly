const fs = require('fs');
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
            if (file.endsWith('dialog.html')) results.push(file);
        }
    });
    return results;
}

const files = walk('src/app/modules');
let count = 0;
const targetPath = path.resolve('src/app/shared/dialogs/form-dialog-shell/form-dialog-shell.component');

for (const htmlFile of files) {
  let content = fs.readFileSync(htmlFile, 'utf8');

  // Must look like a form dialog
  if (!content.includes('<mat-dialog-content') || !content.includes('<form ')) {
      continue;
  }
  
  if (content.includes('app-form-dialog-shell') || content.includes('app-base-dialog')) {
      // already migrated
      continue;
  }

  // Skip deeply customized dialogs
  if (htmlFile.includes('user-dialog') || htmlFile.includes('role-dialog') || htmlFile.includes('booking-details-dialog')) {
      continue;
  }

  console.log('Migrating HTML ' + htmlFile);

  // Regex to parse the title
  const titleRegex = /<h2[^>]*mat-dialog-title[^>]*>([\s\S]*?)<\/h2>/;
  const titleMatch = content.match(titleRegex);
  let titleAttr = 'title="Dialog"';
  if (titleMatch) {
    let titleStr = titleMatch[1].trim();
    if (titleStr.includes('{{') && titleStr.includes('}}')) {
      let expr = titleStr.replace('{{', '').replace('}}', '').trim();
      titleAttr = '[title]="' + expr + '"';
    } else {
      titleAttr = 'title="' + titleStr + '"';
    }
  }

  // Extract inner form fields
  const contentRegex = /<mat-dialog-content[^>]*>([\s\S]*?)<\/mat-dialog-content>/;
  const contentMatch = content.match(contentRegex);
  if (!contentMatch) continue;
  let innerFields = contentMatch[1];

  // Try to find the form tag to extract formGroup and submit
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
    '<form [formGroup]="' + formGroup + '">',
    '  <app-form-dialog-shell ',
    '    ' + titleAttr,
    '    [disabled]="' + formGroup + '.invalid"',
    '    (submit)="' + submitAction + '">',
    '    ' + innerFields,
    '  </app-form-dialog-shell>',
    '</form>'
  ];
  
  const newTemplate = newLines.join('\n');
  fs.writeFileSync(htmlFile, newTemplate);
  count++;

  // Now modify the corresponding TS file
  const tsFile = htmlFile.replace('.html', '.ts');
  if (fs.existsSync(tsFile)) {
      let tsContent = fs.readFileSync(tsFile, 'utf8');
      
      const dir = path.dirname(path.resolve(tsFile));
      let rel = path.relative(dir, targetPath).replace(/\\/g, '/');
      if (!rel.startsWith('.')) rel = './' + rel;
      
      tsContent = tsContent.replace(
        "import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';",
        "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';"
      );
      tsContent = tsContent.replace(
        "MatDialogModule, MatButtonModule,",
        "MatButtonModule, FormDialogShellComponent,"
      );
      tsContent = tsContent.replace(
        "MatButtonModule, MatDialogModule,",
        "MatButtonModule, FormDialogShellComponent,"
      );
      
      if (!tsContent.includes('FormDialogShellComponent')) {
        // Add to imports array if it exists
        tsContent = tsContent.replace(
          "imports: [",
          "imports: [\n    FormDialogShellComponent,"
        );
        tsContent = "import { FormDialogShellComponent } from '" + rel + "';\n" + tsContent;
      }
      fs.writeFileSync(tsFile, tsContent);
  }
}

console.log('Migrated ' + count + ' external HTML dialogs.');
