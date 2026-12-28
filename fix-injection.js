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
    if (!content.includes('private toast = inject(ToastService);')) {
        content = content.replace(/export class ([A-Za-z0-9_]+)( implements [A-Za-z0-9_]+)? \{/, "export class $1$2 {\n  private toast = inject(ToastService);");
        
        // Also make sure `inject` is imported
        if (!content.includes('inject } from')) {
            content = content.replace(/import \{ Component, input, signal/g, "import { Component, input, signal, inject");
        }

        fs.writeFileSync(file, content);
    }
});
console.log('Fixed injection');
