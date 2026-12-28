const fs = require('fs');
const path = require('path');

const targetDir = 'C:\\glided matrix\\Justhome\\admin panel site frontend\\RapidHelp-Admin\\src\\app';

function scanFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('error: (') && content.includes('toastService.error')) {
        console.log(`Potential duplicate in ${filePath}`);
    } else if (content.includes('error =>') && content.includes('toastService.error')) {
        console.log(`Potential duplicate in ${filePath}`);
    } else if (content.includes('err =>') && content.includes('toastService.error')) {
        console.log(`Potential duplicate in ${filePath}`);
    }
}

function scanDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            scanDir(fullPath);
        } else if (fullPath.endsWith('.ts')) {
            scanFile(fullPath);
        }
    }
}

scanDir(targetDir);
