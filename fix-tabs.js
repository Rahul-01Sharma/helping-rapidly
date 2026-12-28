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
    let modified = false;

    if (content.includes('alert(')) {
        // Inject ToastService
        if (!content.includes('ToastService')) {
            content = "import { ToastService } from 'src/app/services/toast.service';\n" + content;
            // add to constructor or as a property
            content = content.replace(/export class [A-Za-z0-9_]+ (?:implements [A-Za-z0-9_]+ )?\{/, "$&\n  private toast = inject(ToastService);");
        }

        // Fix success blocks
        content = content.replace(/if \(res\.succeeded\) (this\.load[A-Za-z0-9_]+\(\));/g, "if (res.succeeded) {\n                ;\n                this.toast.success('Record saved successfully.');\n              }");

        // Fix res.messages alert
        content = content.replace(/else alert\(([^)]+)\);/g, "else this.toast.error();");

        // Fix error block alert
        content = content.replace(/error: \(err\) => alert\(([^)]+)\)/g, "error: (err) => console.error(err)");
        
        // service-zones-tab specifically has raw alert inside catchError or similar
        content = content.replace(/alert\((err[^)]+)\);/g, "this.toast.error();");

        modified = true;
    }

    if (modified) {
        fs.writeFileSync(file, content);
    }
});
console.log('Fixed tabs');
