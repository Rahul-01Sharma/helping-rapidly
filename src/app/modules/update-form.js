const fs = require('fs');
const htmlPath = 'employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(htmlPath, 'utf8');

// Replace department input with dropdown
html = html.replace(/<mat-form-field appearance="outline">\s*<mat-label>Department<\/mat-label>\s*<input matInput formControlName="department"[^>]*\/>\s*<\/mat-form-field>/, 
`<mat-form-field appearance="outline">
  <mat-label>Department</mat-label>
  <mat-select formControlName="departmentId">
    @for (dept of departments(); track dept.id) {
      <mat-option [value]="dept.id">{{ dept.name }}</mat-option>
    }
  </mat-select>
</mat-form-field>`);

// Replace date of birth input with datepicker
html = html.replace(/<mat-form-field appearance="outline">\s*<mat-label>Date of birth<\/mat-label>\s*<input matInput formControlName="dateOfBirth" type="date"\s*\/>\s*<\/mat-form-field>/,
`<mat-form-field appearance="outline">
  <mat-label>Date of birth</mat-label>
  <input matInput formControlName="dateOfBirth" [matDatepicker]="dobPicker" [max]="maxDate" placeholder="MM/DD/YYYY" />
  <mat-datepicker-toggle matIconSuffix [for]="dobPicker"></mat-datepicker-toggle>
  <mat-datepicker #dobPicker></mat-datepicker>
</mat-form-field>`);

fs.writeFileSync(htmlPath, html);
console.log('Modified HTML');
