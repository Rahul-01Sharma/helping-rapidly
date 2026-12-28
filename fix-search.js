const fs = require('fs');
const glob = require('glob');

const htmlFiles = glob.sync('src/app/**/*.html');
for (const file of htmlFiles) {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    if (content.includes('<app-search-bar') && !content.includes('[value]="')) {
        let tsPath = file.replace('.html', '.ts');
        if (fs.existsSync(tsPath)) {
            let tsContent = fs.readFileSync(tsPath, 'utf8');
            let valStr = '';
            if (tsContent.includes('searchQuery = signal')) valStr = '[value]="searchQuery()"';
            else if (tsContent.includes('searchTerm = signal')) valStr = '[value]="searchTerm()"';
            
            if (valStr) {
                // Find all <app-search-bar and insert [value]="..." right after
                content = content.replace(/<app-search-bar/g, `<app-search-bar ${valStr}`);
                changed = true;
            }
        }
    }
    
    if (changed) {
        fs.writeFileSync(file, content);
    }
}
console.log('Fixed search bars in HTML');
