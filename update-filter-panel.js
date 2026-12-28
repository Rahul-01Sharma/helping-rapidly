const fs = require('fs');
const filterPanelPath = 'src/app/shared/components/filter-panel/filter-panel.ts';
let code = fs.readFileSync(filterPanelPath, 'utf8');

if (!code.includes('defaultValue?: any;')) {
    code = code.replace(/options\?: \{ label: string; value: any \}\[\];/, "options?: { label: string; value: any }[];\n  defaultValue?: any;");
}

code = code.replace(/activeCount = computed\(\(\) => \{[\s\S]*?return count;\n  \}\);/, 
`activeCount = computed(() => {
    let count = 0;
    const filters = this.activeFilters();
    for (const filter of this.config()) {
      const val = filters[filter.key];
      const defaultVal = filter.defaultValue !== undefined ? filter.defaultValue : (filter.multiple ? [] : '');
      
      let isActive = false;
      if (filter.multiple) {
         const arr = Array.isArray(val) ? val : (val ? [val] : []);
         const defArr = Array.isArray(defaultVal) ? defaultVal : (defaultVal ? [defaultVal] : []);
         if (arr.length !== defArr.length) { isActive = true; }
         else {
             for(let i=0; i<arr.length; i++) { if(arr[i] !== defArr[i]) { isActive = true; break; } }
         }
      } else {
         if (val !== defaultVal && val !== null && val !== undefined) {
             isActive = true;
         }
      }
      if (isActive) count++;
    }
    
    // Also count keys that are in filters but not in config (like search)
    for (const key in filters) {
       if (!this.config().find(c => c.key === key)) {
          const val = filters[key];
          if (val !== null && val !== undefined && val !== '' && !(Array.isArray(val) && val.length === 0)) {
             count++;
          }
       }
    }
    
    return count;
  });`);

fs.writeFileSync(filterPanelPath, code);
console.log('Updated filter-panel.ts');
