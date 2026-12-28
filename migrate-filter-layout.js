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
            if (file.endsWith('.html')) results.push(file);
        }
    });
    return results;
}

const files = walk('src/app/modules');
let count = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');

  // Check if it's before page-toolbar
  const hasFilterPanel = content.includes('<app-filter-panel');
  if (!hasFilterPanel) continue;

  const filterPanelRegex = /<app-filter-panel[\s\S]*?(?:<\/app-filter-panel>|\/>)\s*/;
  const filterPanelMatch = content.match(filterPanelRegex);
  
  if (!filterPanelMatch) continue;

  // Check if it's already inside page-toolbar
  // If there's a page-toolbar BEFORE the filter panel, it MIGHT be inside.
  // Actually, let's just see if page-toolbar comes AFTER it in the raw string.
  const idxFilter = content.indexOf('<app-filter-panel');
  const idxToolbar = content.indexOf('page-toolbar');
  
  if (idxToolbar > idxFilter) {
      // Remove it from current location
      content = content.replace(filterPanelRegex, '');
      
      const searchBarRegex = /<app-search-bar/;
      if (content.match(searchBarRegex)) {
         content = content.replace(searchBarRegex, filterPanelMatch[0].trim() + '\n      <app-search-bar');
      } else {
         const toolbarRegex = /<div [^>]*page-toolbar[^>]*>\s*/;
         content = content.replace(toolbarRegex, match => match + '  ' + filterPanelMatch[0].trim() + '\n    ');
      }
      fs.writeFileSync(file, content);
      count++;
  }
}

console.log('Migrated ' + count + ' module layouts.');
