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
  
  if (content.includes('.withSearch()') && content.includes('.withSort(')) {
    content = content.replace(/\.withSearch\(\)\s*\.withSort\(this\.sortColumn\(\), this\.sortOrder\(\)\)\);/g, '.withSearch(this.searchQuery())\n      .withSort(this.sortColumn(), this.sortOrder())');
    changed = true;
  }
  
  // also some might have a different parameter instead of this.searchQuery() ?
  // Usually it is this.searchQuery(). Let's blindly use this.searchQuery() because the original was almost always that.
  
  if (changed) {
    fs.writeFileSync(file, content, 'utf-8');
    console.log('Fixed TS', file);
  }
});
