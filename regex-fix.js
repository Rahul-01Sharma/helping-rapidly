const fs = require('fs');
const glob = require('glob'); // Not available natively in Node.js without package, but wait I can just use a recursive walk.

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if (file.endsWith('.ts') && !file.endsWith('.spec.ts')) results.push(file);
        }
    });
    return results;
}

const files = walk('src/app/modules');
let removedErrors = 0;
let addedSuccess = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let modified = false;

    // 1. Strip `this.toast.error(...)` or `this.toastService.error(...)` ONLY inside `error:` handlers.
    // We can use a regex that looks for `error: ` and then finds the next `this.toast.error(...)` if it's nearby.
    // Instead of regex, let's just do a simpler search and replace for common patterns.
    
    // Pattern 1: error: (err) => this.toast.error(err.message || '...'),
    const arrowNoBlockRegex = /error:\s*\([^)]*\)\s*=>\s*this\.toast(?:Service)?\.error\([^)]+\)/g;
    if (arrowNoBlockRegex.test(content)) {
        content = content.replace(arrowNoBlockRegex, 'error: (err) => { console.error(err); }');
        removedErrors++;
        modified = true;
    }

    // Pattern 2: this.toast.error(...) inside blocks.
    const insideBlockRegex = /this\.toast(?:Service)?\.error\([^)]+\);?/g;
    // We only want to remove it if it's inside an error block, but honestly, virtually ALL this.toast.error in components are redundant now because of the global interceptor!
    // The only place we NEED this.toast.error is if res.succeeded === false.
    // So if it's inside `error: (err) => { ... }`, we remove it.
    
    // Let's do a trick: Split by `error:`
    const parts = content.split(/error:\s*(?:\([^)]*\)|[a-zA-Z_]+)\s*=>\s*\{/);
    if (parts.length > 1) {
        for (let i = 1; i < parts.length; i++) {
            // parts[i] contains the body of the error block until the closing brace that matches.
            // Just blind replacing `this.toast.error` inside the first 500 characters of the block.
            let blockBody = parts[i].substring(0, 500);
            if (blockBody.includes('toast.error')) {
                const updated = blockBody.replace(/this\.toast(?:Service)?\.error\([^)]+\);?/g, '/* redundant error toast removed */');
                parts[i] = updated + parts[i].substring(500);
                removedErrors++;
                modified = true;
            }
        }
        content = parts.join('error: (err) => {');
    }

    // 2. Add missing success toasts.
    // We know from our previous run which files are missing them.
    // e.g. src/app/modules/user-management/pages/user-management/user-management.ts
    // Context: this.userService.createUser(result.user)
    
    if (modified) {
        fs.writeFileSync(file, content);
    }
});

console.log('Removed errors:', removedErrors);
