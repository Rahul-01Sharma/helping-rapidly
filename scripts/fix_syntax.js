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

walkDir(appDir, function(filePath) {
    if (filePath.endsWith('.ts')) {
        let tsContent = fs.readFileSync(filePath, 'utf8');
        let modified = false;
        
        // Fix syntax error 1: missing closing parenthesis on load function
        // E.g. this.loadData(1, this.pageSize(); -> this.loadData(1, this.pageSize());
        if (tsContent.match(/this\.(load\w+)\([^;]*\(\)[^;]*;/)) {
           // Need to be careful. Let's just fix the specific cases:
           // this.loadData(1, this.pageSize(); -> this.loadData(1, this.pageSize());
           // this.loadData(this.pageNumber(); -> this.loadData(this.pageNumber());
           let fixed = tsContent.replace(/(this\.load\w+\([^;]+?)\(\)\s*;/g, '());');
           if (fixed !== tsContent) {
               tsContent = fixed;
               modified = true;
           }
        }
        
        // Let's do a more robust regex for the missing parenthesis in my injected code:
        // look for  this.loadData(....; inside onSortChange
        let sortChangeMatch = tsContent.match(/onSortChange.*?\{.*?(this\.load\w+\([^;{}]*);/s);
        if (sortChangeMatch) {
            let call = sortChangeMatch[1];
            // count open and close parens
            let openP = (call.match(/\(/g) || []).length;
            let closeP = (call.match(/\)/g) || []).length;
            if (openP > closeP) {
                let fixedCall = call + ')'.repeat(openP - closeP);
                tsContent = tsContent.replace(call + ';', fixedCall + ';');
                modified = true;
            }
        }
        
        // Fix SortDirection error: change sortDirection = signal<string> to signal<any>
        if (tsContent.includes('sortDirection = signal<string>')) {
            tsContent = tsContent.replace('sortDirection = signal<string>', 'sortDirection = signal<any>');
            modified = true;
        }

        if (modified) {
            fs.writeFileSync(filePath, tsContent, 'utf8');
            console.log("Fixed TS: " + filePath);
        }
    }
    
    if (filePath.endsWith('.html')) {
        let htmlContent = fs.readFileSync(filePath, 'utf8');
        // If sortDirection is used, we can also cast it in the template, but signal<any> fixes it in TS.
    }
});
