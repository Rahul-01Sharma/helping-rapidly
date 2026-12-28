const fs = require('fs');
const path = require('path');

function walkDir(dir) {
    let files = [];
    for (const file of fs.readdirSync(dir)) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            files = files.concat(walkDir(fullPath));
        } else if (fullPath.endsWith('.html')) {
            files.push(fullPath);
        }
    }
    return files;
}

const htmlFiles = walkDir('src/app/modules');
let count = 0;

for (const file of htmlFiles) {
    let content = fs.readFileSync(file, 'utf8');
    
    // The button block can be multiline
    // We can use a regex to match the button with `resetStatFilter()` or `resetSelection`
    const regex = /<button[^>]*\(click\)="resetStatFilter\(\)"[\s\S]*?<\/button>/g;
    
    if (regex.test(content)) {
        content = content.replace(regex, '');
        fs.writeFileSync(file, content);
        console.log('Removed from ' + file);
        count++;
    }
}

console.log('Done! Removed from ' + count + ' files.');
