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
  if (!content.includes('template: `')) continue;
  
  // Must look like a standard mat-dialog
  if (!content.includes('<mat-dialog-content') || !content.includes('<h2 ') || !content.includes('<form ')) {
      continue;
  }

  console.log('Migrating', file);

  // Parse original template
  const templateMatch = content.match(/template:\s*`([\s\S]*?)`/);
  if (!templateMatch) continue;
  const originalTemplate = templateMatch[1];

  // Extract title and strip HTML
  let titleMatch = originalTemplate.match(/<h2[^>]*>([\s\S]*?)<\/h2>/);
  let titleAttr = '';
  if (titleMatch) {
      let titleContent = titleMatch[1].trim();
      // Strip HTML tags
      titleContent = titleContent.replace(/<[^>]*>/g, '').trim();
      
      if (titleContent.includes('{{')) {
          let inner = titleContent.replace(/\{\{\s*(.*?)\s*\}\}/g, '$1');
          titleAttr = `[title]="` + inner + `"`;
      } else {
          titleAttr = `title="${titleContent}"`;
      }
  }

  // Extract form
  let formMatch = originalTemplate.match(/<form \[formGroup\]="([^"]+)"(?:\s*\(ngSubmit\)="([^"]+)")?>/);
  if (!formMatch) continue;
  let formGroup = formMatch[1];
  let submitAction = 'onSubmit()';
  if (formMatch[2]) submitAction = formMatch[2];

  // Extract form content
  let contentMatch = originalTemplate.match(/<mat-dialog-content[^>]*>([\s\S]*?)<\/mat-dialog-content>/);
  if (!contentMatch) continue;
  let formContent = contentMatch[1].trim();

  // Extract cancel text
  let cancelText = 'Cancel';
  let cancelMatch = originalTemplate.match(/<button[^>]*mat-dialog-close[^>]*>([\s\S]*?)<\/button>/);
  if (cancelMatch) cancelText = cancelMatch[1].replace(/<[^>]*>/g, '').trim() || 'Cancel';

  // Build new template
  const newTemplate = `
    <form [formGroup]="${formGroup}">
      <app-form-dialog-shell 
        ${titleAttr}
        [disabled]="${formGroup}.invalid || isSubmitting()"
        [isLoading]="isSubmitting()"
        cancelText="${cancelText}"
        (submit)="${submitAction}"
        (cancel)="onCancel()">
        
        <div class="flex flex-col gap-4 min-w-[360px] md:min-w-[500px]">
          ${formContent}
        </div>

      </app-form-dialog-shell>
    </form>
  `;

  // Replace imports
  content = content.replace(
      "import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';", 
      "import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';\nimport { FormDialogShellComponent } from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component';"
  );
  content = content.replace("MatDialogModule,", "FormDialogShellComponent,");
  content = content.replace("MatDialogModule ,", "FormDialogShellComponent,");

  // Fix import paths properly based on exact depth
  const depth = file.split(path.sep).length - 3;
  let relativePath = '../'.repeat(depth) + 'shared/dialogs/form-dialog-shell/form-dialog-shell.component';
  
  // Actually let's just use replace with the calculated path
  content = content.replace("from '../../../shared/dialogs/form-dialog-shell/form-dialog-shell.component'", "from '" + relativePath + "'");

  // Inject signal and onCancel
  if (!content.includes('isSubmitting = signal(')) {
      let classStart = content.indexOf('export class ');
      if (classStart !== -1) {
          let classBodyStart = content.indexOf('{', classStart);
          content = content.slice(0, classBodyStart + 1) + '\n  isSubmitting = signal(false);\n  onCancel() { this.dialogRef?.close(); }\n' + content.slice(classBodyStart + 1);
      }
  }

  // Inject signal import
  if (!content.includes('signal }') && !content.includes('signal,')) {
      content = content.replace(/import \{ Component/g, "import { Component, signal");
  }

  // Replace old template exactly
  content = content.replace(templateMatch[0], 'template: `\n' + newTemplate + '\n`');

  fs.writeFileSync(file, content);
  count++;
}
console.log('Migrated ' + count + ' inline dialogs successfully.');
