const fs = require('fs');

const files = [
    'src/app/modules/service/tabs/service-content-tab/service-content-tab.ts',
    'src/app/modules/service/tabs/service-faqs-tab/service-faqs-tab.ts',
    'src/app/modules/service/tabs/service-process-tab/service-process-tab.ts',
    'src/app/modules/service/tabs/service-reviews-tab/service-reviews-tab.ts',
    'src/app/modules/service/tabs/service-variants-tab/service-variants-tab.ts'
];

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');

    // Remove old alert references completely
    content = content.replace(/else alert\(res\.messages[^)]+\) \|\| '[^']+'\);/g, "else this.toast.error(res.messages?.join(', ') || 'Error');");
    content = content.replace(/error: \(err\) => alert\(err[^)]+\) \|\| '[^']+'\)/g, "error: (err) => console.error(err)");
    content = content.replace(/else alert\(res\.messages\?\.join\([^)]+\)\s*\|\|\s*'[^']+'\);/g, "else this.toast.error(res.messages?.join(', ') || 'Error');");
    content = content.replace(/error: \(err\) => alert\([^)]+\)\s*\|\|\s*'[^']+'\)/g, "error: (err) => console.error(err)");
    
    // Some are slightly different
    content = content.replace(/alert\(err\.error\?\.messages\?\.join\([^)]+\)\s*\|\|\s*'[^']+'\)/g, "console.error(err)");
    
    // Inject ToastService
    if (!content.includes('ToastService')) {
        content = "import { ToastService } from '../../../services/toast.service';\n" + content;
        content = content.replace(/export class ([A-Za-z0-9_]+) \{/, "export class $1 {\n  private toast = inject(ToastService);");
    }

    // Success toasts
    content = content.replace(/if \(res\.succeeded\)\s+(this\.load[A-Za-z0-9_]+\(\));/g, "if (res.succeeded) { $1; this.toast.success('Record saved successfully.'); }");
    content = content.replace(/\.delete\(([^)]*)\)\.subscribe\(\(\) => (this\.load[A-Za-z0-9_]+\(\))\);/g, ".delete($1).subscribe(() => { $2; this.toast.success('Record deleted successfully.'); });");

    fs.writeFileSync(file, content);
});

// Zones tab separately due to different structure
const zonesFile = 'src/app/modules/service/tabs/service-zones-tab/service-zones-tab.ts';
let zonesContent = fs.readFileSync(zonesFile, 'utf8');
if (!zonesContent.includes('ToastService')) {
    zonesContent = "import { ToastService } from '../../../services/toast.service';\n" + zonesContent;
    zonesContent = zonesContent.replace(/export class ([A-Za-z0-9_]+) implements OnInit \{/, "export class $1 implements OnInit {\n  private toast = inject(ToastService);");
}
zonesContent = zonesContent.replace(/alert\(err\.message \|\| '[^']+'\);/g, "this.toast.error(err.message || 'Error');");
zonesContent = zonesContent.replace(/if \(res\.succeeded\) this\.loadZones\(\);/g, "if (res.succeeded) { this.loadZones(); this.toast.success('Record saved successfully.'); }");
zonesContent = zonesContent.replace(/\.delete\(row\.id\)\.subscribe\(\(\) => this\.loadZones\(\)\);/g, ".delete(row.id).subscribe(() => { this.loadZones(); this.toast.success('Record deleted successfully.'); });");
fs.writeFileSync(zonesFile, zonesContent);

console.log('Fixed tabs explicitly');
