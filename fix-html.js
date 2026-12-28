const fs = require('fs');
const path = require('path');

const modulePath = path.join(__dirname, 'src', 'app', 'modules', 'ai-analytics');
const pagesPath = path.join(modulePath, 'pages');

const pages = [
  'overview',
  'revenue-finance',
  'bookings',
  'workers',
  'customers',
  'services-zones',
  'ai-insights',
  'forecasts'
];

pages.forEach(p => {
  const htmlFile = path.join(pagesPath, p, `${p}.component.html`);
  if (fs.existsSync(htmlFile)) {
    let content = fs.readFileSync(htmlFile, 'utf8');
    
    // Replace breadcrumbs with nothing
    content = content.replace(/\[breadcrumbs\]="\[.*?\]"/g, '');
    
    // Replace [totalCount] with [totalItems]
    content = content.replace(/\[totalCount\]/g, '[totalItems]');
    
    // Replace [showActions]="false" with [actions]="[]" (or remove)
    content = content.replace(/\[showActions\]="false"/g, '[actions]="[]"');

    fs.writeFileSync(htmlFile, content);
  }
});

console.log('HTML files fixed successfully');
