const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '../src/app/modules');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
    });
}

const htmlFiles = [];
walkDir(appDir, function(filePath) {
    if (filePath.endsWith('.html')) {
        htmlFiles.push(filePath);
    }
});

htmlFiles.forEach(htmlFile => {
    let htmlContent = fs.readFileSync(htmlFile, 'utf8');
    
    if (htmlContent.includes('<app-data-table')) {
        if (!htmlContent.includes('[sortActive]')) {
            htmlContent = htmlContent.replace(/<app-data-table/g, '<app-data-table\n        [sortActive]="sortColumn()"\n        [sortDirection]="$any(sortDirection())"\n        (sortChange)="onSortChange($event)"');
            fs.writeFileSync(htmlFile, htmlContent, 'utf8');
        }
        
        let tsFile = htmlFile.replace('.html', '.ts');
        if (fs.existsSync(tsFile)) {
            let tsContent = fs.readFileSync(tsFile, 'utf8');
            
            // ADD SIGNALS
            if (!tsContent.includes('sortColumn = signal<string>')) {
                // Find export class name {
                tsContent = tsContent.replace(/(export class [a-zA-Z0-9_]+(?: implements [a-zA-Z0-9_, ]+)?\s*\{)/, "$1\n  sortColumn = signal<string>('');\n  sortDirection = signal<any>('');");
            }
            
            // ADD onSortChange METHOD
            if (!tsContent.includes('onSortChange(event:')) {
                let loadFnMatch = tsContent.match(/onPageChange.*?this\.(load\w+)\(/s);
                if (!loadFnMatch) {
                    loadFnMatch = tsContent.match(/onSearch.*?this\.(load\w+)\(/s);
                }
                let loadFn = loadFnMatch ? loadFnMatch[1] : 'loadData';
                
                let loadCallMatch = tsContent.match(new RegExp('(this\\.' + loadFn + '\\([^;{}]*\\))'));
                let loadCall = loadCallMatch ? loadCallMatch[1] : ('this.' + loadFn + '()');
                
                let sortMethod = "\n  onSortChange(event: { active: string; direction: string }) {\n    this.sortColumn.set(event.active);\n    this.sortDirection.set(event.direction);\n    if ((this as any).pageNumber) (this as any).pageNumber.set(1);\n    " + loadCall + ";\n  }\n";
                
                tsContent = tsContent.replace(/}\s*$/, sortMethod + '\n}\n');
            }
            
            // MODIFY QueryBuilder or query object inside load function
            if (!tsContent.includes('withSort(this.sortColumn()') && !tsContent.includes('query.sortColumn = this.sortColumn()')) {
                if (tsContent.includes('QueryBuilder')) {
                    tsContent = tsContent.replace(/(\.withPage\([^)]+\))/, "$1\n        .withSort(this.sortColumn(), this.sortDirection() as any)");
                } else if (tsContent.includes('const query: any = {')) {
                    tsContent = tsContent.replace(/(const query: any = \{.*?\};)/s, "$1\n      if (this.sortColumn()) {\n        query.sortColumn = this.sortColumn();\n        query.sortOrder = this.sortDirection();\n      }");
                } else if (tsContent.includes('let query =')) {
                    tsContent = tsContent.replace(/(let query = `\?pageNumber=\$\{.*?pageSize=\$\{.*?\}`;)/s, "$1\n      if (this.sortColumn()) {\n        query += `&sortColumn=${this.sortColumn()}&sortOrder=${this.sortDirection()}`;\n      }");
                }
            }
            
            // Import signal if missing
            if (!tsContent.includes('signal,')) {
                tsContent = tsContent.replace(/import \{([^}]*)\} from '@angular\/core';/, function(match, p1) {
                    if (!p1.includes('signal')) {
                        return "import { signal, " + p1 + "} from '@angular/core';";
                    }
                    return match;
                });
            }

            fs.writeFileSync(tsFile, tsContent, 'utf8');
            console.log("Fixed TS: " + tsFile);
        }
    }
});
