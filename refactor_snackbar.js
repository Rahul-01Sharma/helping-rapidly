const fs = require('fs');
const path = require('path');

const targetDir = 'C:\\glided matrix\\Justhome\\admin panel site frontend\\RapidHelp-Admin\\src\\app';

function refactorFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;
    
    if (!content.includes('MatSnackBar') && !content.includes('snackBar.open')) return;

    // Remove MatSnackBar imports
    content = content.replace(/import\s*{[^}]*MatSnackBar[^}]*}\s*from\s*['"]@angular\/material\/snack-bar['"];?\r?\n/g, '');

    // Add ToastService import if not present
    if (!content.includes('ToastService')) {
        let absoluteToastPath = 'C:\\glided matrix\\Justhome\\admin panel site frontend\\RapidHelp-Admin\\src\\app\\services\\toast.service.ts';
        let rel = path.relative(path.dirname(filePath), absoluteToastPath).replace(/\\/g, '/').replace('.ts', '');
        if (!rel.startsWith('.')) rel = './' + rel;
        
        let importStatement = `import { ToastService } from '${rel}';\n`;
        content = importStatement + content;
    }

    // Replace constructor injection or inject()
    content = content.replace(/private\s+snackBar\s*:\s*MatSnackBar/g, 'private toastService: ToastService');
    content = content.replace(/public\s+snackBar\s*:\s*MatSnackBar/g, 'public toastService: ToastService');
    content = content.replace(/snackBar\s*=\s*inject\(\s*MatSnackBar\s*\)/g, 'toastService = inject(ToastService)');

    // First pass: try to extract panelClass to map to success/error/warning/info
    // Example: this.snackBar.open(msg, action, { panelClass: ['error-toast'] })
    const openRegex = /this\.snackBar\.open\(\s*([^,]+)(?:,\s*[^,]+)?(?:,\s*\{[^}]*panelClass:\s*\[['"]([^'"]+)['"]\][^}]*\})?\)/g;
    content = content.replace(openRegex, (match, message, panelClass) => {
        if (panelClass && panelClass.includes('error')) {
            return `this.toastService.error(${message})`;
        } else if (panelClass && panelClass.includes('warning')) {
            return `this.toastService.warning(${message})`;
        } else if (panelClass && panelClass.includes('info')) {
            return `this.toastService.info(${message})`;
        } else if (panelClass) {
            return `this.toastService.success(${message})`;
        } else {
            // No panel class, but wait, match might have captured action and config
            return `this.toastService.success(${message})`;
        }
    });

    // Fallback: replace basic this.snackBar.open(msg) without panelClass to success
    // Be careful not to match the replaced this.toastService.success 
    // The previous regex catches most things, but let's do a catchall for snackBar.open
    content = content.replace(/this\.snackBar\.open\(([^,]+)[^)]*\)/g, 'this.toastService.success($1)');

    if (original !== content) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Refactored: ${filePath}`);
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
