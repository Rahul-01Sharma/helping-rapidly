const fs = require('fs');
const htmlPath = 'employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(htmlPath, 'utf8');

// The template has:
// @if (!isViewMode) {
//   <input #fileInput type="file" (change)="onImageUpload($event)" accept="image/*" hidden />
// }
//
// We want to just leave it outside
html = html.replace(/@if \(!isViewMode\) \{\s*<input #fileInput type="file" \(change\)="onImageUpload\(\$event\)" accept="image\/\*" hidden \/>\s*\}/, 
'<input #fileInput type="file" (change)="onImageUpload($event)" accept="image/*" hidden />');

fs.writeFileSync(htmlPath, html);
console.log('Fixed fileInput scope');
