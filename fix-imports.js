const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/app/**/*.ts');
for (const file of files) {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    if (content.includes('hasExternalFilters = computed')) {
        // Need to ensure `computed` is imported from @angular/core
        if (!content.includes('import { computed') && !content.includes(', computed')) {
            // Find the @angular/core import
            const coreImportRegex = /import\s+\{([^}]+)\}\s+from\s+['"]@angular\/core['"];/;
            const match = content.match(coreImportRegex);
            if (match) {
                const newImport = match[1] + ', computed';
                content = content.replace(match[0], `import {${newImport}} from '@angular/core';`);
                changed = true;
            } else {
                // If there's no core import, add it
                content = `import { computed } from '@angular/core';\n` + content;
                changed = true;
            }
        }
    }
    
    if (changed) {
        fs.writeFileSync(file, content);
    }
}
console.log('Fixed imports for computed');
