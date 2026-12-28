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
            htmlContent = htmlContent.replace('<app-data-table', '<app-data-table\n        [sortActive]="sortColumn()"\n        [sortDirection]="sortDirection()"\n        (sortChange)="onSortChange($event)"');
            fs.writeFileSync(htmlFile, htmlContent, 'utf8');
            console.log("Modified HTML: " + htmlFile);
        }
        
        let tsFile = htmlFile.replace('.html', '.ts');
        if (fs.existsSync(tsFile)) {
            let tsContent = fs.readFileSync(tsFile, 'utf8');
            
            if (!tsContent.includes('sortColumn = signal<string>')) {
                // Try replacing different common signal declarations
                let replaced = false;
                
                ["pageNumber = signal<number>(1);", "pageSize = signal<number>(10);", "searchQuery = signal('');", "totalCount = signal<number>(0);"].forEach(target => {
                    if (!replaced && tsContent.includes(target)) {
                        tsContent = tsContent.replace(target, target + "\n  sortColumn = signal<string>('');\n  sortDirection = signal<string>('');");
                        replaced = true;
                    }
                });
                
                let loadFnMatch = tsContent.match(/onPageChange.*?this\.(load\w+)\(/s);
                if (!loadFnMatch) {
                    loadFnMatch = tsContent.match(/onSearch.*?this\.(load\w+)\(/s);
                }
                
                let loadFn = loadFnMatch ? loadFnMatch[1] : 'loadData';
                
                let callMatch = tsContent.match(new RegExp('onSearch.*?(this\\.' + loadFn + '\\([^)]*\\))', 's'));
                let loadCall = callMatch ? callMatch[1] : 'this.' + loadFn + '()';
                
                let sortMethod = "\n  onSortChange(event: { active: string; direction: string }) {\n    this.sortColumn.set(event.active);\n    this.sortDirection.set(event.direction);\n    this.pageNumber.set(1);\n    " + loadCall + ";\n  }\n";
                
                if (tsContent.includes('onPageChange(')) {
                    tsContent = tsContent.replace('onPageChange(', sortMethod + '\n  onPageChange(');
                } else {
                    tsContent = tsContent.replace(/}\s*$/, sortMethod + '\n}');
                }
                
                if (tsContent.includes('builder') && tsContent.includes('QueryBuilder')) {
                    tsContent = tsContent.replace(/(\.withPage\([^)]+\))/, "$1\n      .withSort(this.sortColumn(), this.sortDirection() as any)");
                } else if (tsContent.includes('const query: any = {')) {
                    tsContent = tsContent.replace(/(const query: any = \{.*?pageSize: this\.pageSize\(\),\n      \};)/s, "$1\n      if (this.sortColumn()) {\n        query.sortColumn = this.sortColumn();\n        query.sortOrder = this.sortDirection();\n      }");
                } else if (tsContent.includes('let query =')) {
                    tsContent = tsContent.replace(/(let query = \?pageNumber=\$\{.*?pageSize=\$\{.*?\};)/s, "$1\n      if (this.sortColumn()) {\n        query += &sortColumn=\&sortOrder=\;\n      }");
                }
                
                fs.writeFileSync(tsFile, tsContent, 'utf8');
                console.log("Modified TS: " + tsFile);
            }
        }
    }
});
