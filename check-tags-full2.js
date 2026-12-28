const fs = require('fs');
const html = fs.readFileSync('src/app/modules/employee-management/dialogs/user-dialog.html', 'utf8');

const regex = /<\/?(div|mat-tab|mat-tab-group|mat-form-field|mat-label|input|mat-icon|mat-select|mat-option|p|span|button|label|h2|h4|form|mat-dialog-content|mat-checkbox|ng-template|img)(?:\s+[^>]*?)?>/g;

let stack = [];
let match;
while ((match = regex.exec(html)) !== null) {
  const tagMatch = match[0];
  const tagName = match[1];
  const isSelfClosing = tagMatch.endsWith('/>') || ['input', 'img'].includes(tagName);
  const isClosing = tagMatch.startsWith('</');
  
  const upToMatch = html.substring(0, match.index);
  const lineNo = upToMatch.split('\n').length;
  
  if (isSelfClosing) continue;
  
  if (isClosing) {
    const top = stack.pop();
    if (!top || top.name !== tagName) {
      console.log('Mismatch at line ' + lineNo + ': Expected </' + (top ? top.name : 'NONE') + '>, found ' + tagMatch);
      console.log('Stack was: ', stack.map(s => s.name + ':' + s.line));
      console.log('Last popped: ' + (top ? top.name + ':' + top.line : 'none'));
      process.exit(1);
    }
  } else {
    stack.push({ name: tagName, line: lineNo });
  }
}
