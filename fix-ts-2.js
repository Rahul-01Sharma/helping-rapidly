const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    if (fs.statSync(file).isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      results.push(file);
    }
  });
  return results;
}

const tsFiles = walk('src/app/modules').filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'));

tsFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf-8');
  let changed = false;
  
  if (content.includes('.withSearch()')) {
    content = content.replace(/\.withSearch\(\)\s*\.withSort\(this\.sortColumn\(\), this\.sortOrder\(\)\)/g, '.withSearch(this.searchQuery())\n      .withSort(this.sortColumn(), this.sortOrder() as any)');
    changed = true;
  }
  
  if (content.includes('sortOrder = signal<string>')) {
      content = content.replace(/sortOrder = signal<string>\(''\);/g, "sortOrder = signal<'asc'|'desc'|string>('');");
      changed = true;
  }
  
  if (file.includes('inventory-management.ts') && content.includes('onSortChange(sort: Sort): void {')) {
      // It already had sorting, let's remove the one we injected
      content = content.replace(/onSortChange\(sort: \{ active: string; direction: string \}\): void \{\s*this\.sortColumn\.set\(sort\.active\);\s*this\.sortOrder\.set\(sort\.direction\);\s*this\.pageNumber\.set\(1\);\s*this\.loadData\(\);\s*\}/, "");
      changed = true;
  }

  // Double check any missed withSort that don't have 'as any'
  content = content.replace(/\.withSort\(this\.sortColumn\(\), this\.sortOrder\(\)\)/g, '.withSort(this.sortColumn(), this.sortOrder() as any)');

  if (changed) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log('Fixed TS', file);
  }
});
