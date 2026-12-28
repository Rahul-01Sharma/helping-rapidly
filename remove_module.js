const fs = require('fs');
const path = require('path');

const targetDir = 'C:\\glided matrix\\Justhome\\admin panel site frontend\\RapidHelp-Admin\\src\\app';

function refactorFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Remove MatSnackBarModule imports and references in imports array
    content = content.replace(/import\s*{[^}]*MatSnackBarModule[^}]*}\s*from\s*['"]@angular\/material\/snack-bar['"];?\r?\n/g, '');
    content = content.replace(/,\s*MatSnackBarModule|MatSnackBarModule\s*,?/g, '');
    
    // Remove ToastrModule from component imports if mistakenly added, but ToastrService doesn't need to be in imports array usually.
    // Also remove MatSnackBar if any leftovers
    content = content.replace(/,\s*MatSnackBar|MatSnackBar\s*,?/g, '');

    if (original !== content) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Removed MatSnackBarModule from: ${filePath}`);
    }
}

function scanDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            scanDir(fullPath);
        } else if (fullPath.endsWith('.ts')) {
            refactorFile(fullPath);
        }
    }
}

scanDir(targetDir);
console.log('Done');
