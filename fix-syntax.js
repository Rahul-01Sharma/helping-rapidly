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
    content = content.replace(/\{ console\.error\(err\); \} \|\| '[^']+'\)/g, "{ console.error(err); }");
    fs.writeFileSync(file, content);
});
console.log('Fixed syntax error');
