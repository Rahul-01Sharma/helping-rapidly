const fs = require('fs');
const filterPanelPath = 'src/app/shared/components/filter-panel/filter-panel.ts';
let code = fs.readFileSync(filterPanelPath, 'utf8');

code = code.replace(/if \(val !== defaultVal && val !== null && val !== undefined\) \{/, 
`let actualVal = val;
         if ((actualVal === null || actualVal === undefined || actualVal === '') && isBinaryStatus(filter)) {
            actualVal = defaultVal; // Fallback to default if empty
         }
         if (actualVal !== defaultVal && actualVal !== null && actualVal !== undefined && actualVal !== '') {`);

fs.writeFileSync(filterPanelPath, code);
console.log('Fixed binary activeCount when val is empty');
