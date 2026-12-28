const fs = require('fs');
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
files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/import \{ FormDialogShellComponent \} from '\.\.\/\.\.\/\.\.\/\.\.\/shared/g, "import { FormDialogShellComponent } from '../../../shared");
    fs.writeFileSync(file, content);
});
console.log('Fixed imports properly');
