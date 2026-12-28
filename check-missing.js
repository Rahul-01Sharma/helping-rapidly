const fs = require('fs');
const glob = require('fs').readdirSync;
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = path.join(dir, file);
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
files.forEach(file => {
    const content = fs.readFileSync(file, 'utf8');
    if (content.includes('.create(') || content.includes('.update(') || content.includes('createUser') || content.includes('createWorker')) {
        if (!content.includes('toast.success')) {
            console.log('Missing success toast in:', file);
        }
    }
});
