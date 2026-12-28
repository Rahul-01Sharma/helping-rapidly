const fs = require('fs');
const files = [
    'src/app/modules/service/tabs/service-content-tab/service-content-tab.ts',
    'src/app/modules/service/tabs/service-faqs-tab/service-faqs-tab.ts',
    'src/app/modules/service/tabs/service-process-tab/service-process-tab.ts',
    'src/app/modules/service/tabs/service-reviews-tab/service-reviews-tab.ts',
    'src/app/modules/service/tabs/service-variants-tab/service-variants-tab.ts',
    'src/app/modules/service/tabs/service-zones-tab/service-zones-tab.ts'
];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    
    // Inject ToastService
    if (!content.includes('ToastService')) {
        content = "import { ToastService } from 'src/app/services/toast.service';\nimport { inject } from '@angular/core';\n" + content;
        content = content.replace(/export class ([A-Za-z0-9_]+) (?:implements [A-Za-z0-9_]+ )?\{/, "export class $1 {\n  private toast = inject(ToastService);");
    }

    // Fix if (res.succeeded) this.loadX();
    content = content.replace(/if \(res\.succeeded\)\s+(this\.load[A-Za-z0-9_]+\(\));/g, "if (res.succeeded) { $1; this.toast.success('Record saved successfully.'); }");

    // Fix else alert(...)
    content = content.replace(/else\s+alert\((res\.messages\?\.join\([^)]+\)\s*\|\|\s*'[^']+')\);/g, "else { this.toast.error($1); }");

    // Fix error: (err) => alert(...)
    content = content.replace(/error:\s*\(err\)\s*=>\s*alert\([^)]+\)/g, "error: (err) => { console.error(err); }");

    // Fix alert(err.message || ...)
    content = content.replace(/alert\((err\.message[^)]+)\);/g, "this.toast.error($1);");

    // Add toast to delete calls: e.g. this.contentService.delete(row.id).subscribe(() => this.loadContent());
    content = content.replace(/\.delete\(([^)]+)\)\.subscribe\(\(\) => (this\.load[A-Za-z0-9_]+\(\))\);/g, ".delete($1).subscribe(() => { $2; this.toast.success('Record deleted successfully.'); });");

    fs.writeFileSync(file, content);
});
console.log('Fixed tabs safely');
