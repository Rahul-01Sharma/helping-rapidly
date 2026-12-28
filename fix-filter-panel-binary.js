const fs = require('fs');
const filterPanelPath = 'src/app/shared/components/filter-panel/filter-panel.ts';
let code = fs.readFileSync(filterPanelPath, 'utf8');

code = code.replace(/const defaultVal = filter\.defaultValue !== undefined \? filter\.defaultValue : \(filter\.multiple \? \[\] : ''\);/,
`let defaultVal = filter.defaultValue !== undefined ? filter.defaultValue : (filter.multiple ? [] : '');
      // If it's a binary status toggle, SearchBar forces positiveToggleOption
      if (isBinaryStatus(filter)) {
          defaultVal = positiveToggleOption(filter).value;
      }`);

fs.writeFileSync(filterPanelPath, code);
console.log('Fixed FilterPanel activeCount for binary statuses');
