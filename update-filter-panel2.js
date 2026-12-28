const fs = require('fs');
const filterPanelPath = 'src/app/shared/components/filter-panel/filter-panel.ts';
let code = fs.readFileSync(filterPanelPath, 'utf8');

if (!code.includes('hasExternalFilters')) {
    code = code.replace(/activeFilters = input<Record<string, any>>\(\{.*?\}\);/, "activeFilters = input<Record<string, any>>({});\n  hasExternalFilters = input<boolean>(false);");
    code = code.replace(/@if \(activeCount\(\) > 0\) \{/g, "@if (activeCount() > 0 || hasExternalFilters()) {");
    fs.writeFileSync(filterPanelPath, code);
    console.log('Updated filter-panel.ts with hasExternalFilters');
}
