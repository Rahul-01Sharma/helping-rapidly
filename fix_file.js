const fs = require('fs');

const file = 'C:\\glided matrix\\Justhome\\admin panel site frontend\\RapidHelp-Admin\\src\\app\\shared\\components\\file-upload\\file-upload.ts';
let content = fs.readFileSync(file, 'utf8');

// The original lines might be snackBar.open(...) depending on if it got restored correctly.
// Let's replace both just in case.

content = content.replace(
    /this\.snackBar\.open\(`Maximum \$\{this\.maxFiles\(\)\} files allowed`, 'Close', \{ duration: 3000 \}\);/g,
    'this.toastService.error(`Maximum ${this.maxFiles()} files allowed`);'
);

content = content.replace(
    /this\.toastService\.success\(`Maximum \$\{this\.maxFiles\(\)\} files allowed`, 'Close', \{ duration: 3000 \}\);/g,
    'this.toastService.error(`Maximum ${this.maxFiles()} files allowed`);'
);

content = content.replace(
    /this\.snackBar\.open\(`\$\{file\.name\} exceeds \$\{this\.maxSizeMb\(\)\}MB limit`, 'Close', \{ duration: 3000 \}\);/g,
    'this.toastService.error(`${file.name} exceeds ${this.maxSizeMb()}MB limit`);'
);

content = content.replace(
    /this\.toastService\.success\(`\$\{file\.name\} exceeds \$\{this\.maxSizeMb\(\)\}MB limit`, 'Close', \{ duration: 3000 \}\);/g,
    'this.toastService.error(`${file.name} exceeds ${this.maxSizeMb()}MB limit`);'
);

// We still need to replace MatSnackBarModule if it's there
content = content.replace(/import\s*{[^}]*MatSnackBarModule[^}]*}\s*from\s*['"]@angular\/material\/snack-bar['"];?\r?\n/g, '');
content = content.replace(/,\s*MatSnackBarModule|MatSnackBarModule\s*,?/g, '');
content = content.replace(/import\s*{[^}]*MatSnackBar[^}]*}\s*from\s*['"]@angular\/material\/snack-bar['"];?\r?\n/g, '');
content = content.replace(/,\s*MatSnackBar|MatSnackBar\s*,?/g, '');
content = content.replace(/private\s+snackBar\s*=\s*inject\(MatSnackBar\);/g, '');
content = content.replace(/private\s+snackBar\s*:\s*MatSnackBar/g, 'private toastService: ToastService');

fs.writeFileSync(file, content, 'utf8');
console.log('Fixed file-upload.ts');
