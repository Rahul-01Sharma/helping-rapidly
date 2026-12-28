const fs = require('fs');
const html = fs.readFileSync('src/app/modules/employee-management/dialogs/user-dialog.html', 'utf8');
const lines = html.split('\n');

let stack = [];
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  const tags = [...line.matchAll(/<\/?(div|mat-tab|mat-tab-group|mat-form-field|mat-label|input|mat-icon|mat-select|mat-option|p|span|button|label|h2|h4|form|mat-dialog-content|mat-checkbox|ng-template|img)(?:\s+[^>]*)?>/g)];
  
  for (const match of tags) {
    const tagMatch = match[0];
    const tagName = match[1];
    const isSelfClosing = tagMatch.endsWith('/>') || ['input', 'img'].includes(tagName);
    const isClosing = tagMatch.startsWith('</');
    
    if (isSelfClosing) continue;
    
    if (isClosing) {
      const top = stack.pop();
      if (!top || top.name !== tagName) {
        console.log('Mismatch at line ' + (i + 1) + ': Expected </' + (top ? top.name : 'NONE') + '>, found ' + tagMatch);
        console.log('Stack was: ' + stack.map(s => s.name).join(' > '));
        return;
      }
    } else {
      stack.push({ name: tagName, line: i + 1 });
    }
  }
}
if (stack.length > 0) {
  console.log('Unclosed tags remaining:', stack.map(s => s.name + ':' + s.line));
} else {
  console.log('All tags matched correctly!');
}
