const fs = require('fs');
const glob = require('glob');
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
const files = walk('src/app/modules/service/tabs');
files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    content = content.replace(/import \{ ToastService \} from 'src\/app\/services\/toast\.service';/g, "import { ToastService } from '../../../../services/toast.service';");
    fs.writeFileSync(file, content);
});
console.log('Fixed imports again');
