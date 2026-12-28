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
      results.push(file);
    }
  });
  return results;
}

const tsFiles = walk('src/app/modules').filter(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
const htmlFiles = walk('src/app/modules').filter(f => f.endsWith('.html'));

let updatedComponents = 0;

tsFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf-8');
  
  if (content.includes('loadData()') && content.includes('QueryBuilder.create()') && !content.includes('sortColumn = signal')) {
    
    // Add sortColumn and sortOrder signals
    content = content.replace(/export class .*? {/, match => match + "\n  sortColumn = signal<string>('');\n  sortOrder = signal<string>('');\n");

    // Add withSort to loadData
    content = content.replace(/\.withSearch\((.*?)\)/, ".withSearch()\n      .withSort(this.sortColumn(), this.sortOrder())");

    // Add onSortChange method at end of class (before last brace)
    content = content.replace(/}\s*$/, "\n  onSortChange(sort: { active: string; direction: string }): void {\n    this.sortColumn.set(sort.active);\n    this.sortOrder.set(sort.direction);\n    this.pageNumber.set(1);\n    this.loadData();\n  }\n}\n");

    fs.writeFileSync(file, content, 'utf-8');
    
    const htmlFile = htmlFiles.find(h => h.replace('.html', '') === file.replace('.ts', ''));
    if (htmlFile) {
      let htmlContent = fs.readFileSync(htmlFile, 'utf-8');
      if (htmlContent.includes('<app-data-table') && !htmlContent.includes('(sortChange)=')) {
        htmlContent = htmlContent.replace(/<app-data-table/, "<app-data-table\n        [sortActive]=\"sortColumn()\"\n        [sortDirection]=\"(sortOrder())\"\n        (sortChange)=\"onSortChange()\"");
        fs.writeFileSync(htmlFile, htmlContent, 'utf-8');
        updatedComponents++;
      }
    }
  }
});
console.log('Updated components:', updatedComponents);
