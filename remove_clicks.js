const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else {
      if (fullPath.endsWith('.html')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let original = content;
        
        // Remove click handlers from clickable-card
        content = content.replace(/\(click\)="onStatCardClick\([^)]*\)"/g, '');
        
        // Remove class bindings for selection
        content = content.replace(/\[class\.active\]="[^"]*"/g, '');
        content = content.replace(/\[class\.selected-card\]="[^"]*"/g, '');

        if (content !== original) {
          fs.writeFileSync(fullPath, content);
          console.log('Updated HTML:', fullPath);
        }
      } else if (fullPath.endsWith('.scss')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        let original = content;
        
        // Remove cursor: pointer; from clickable-card block or anywhere it might refer to it.
        // Actually, let's strictly replace cursor: pointer; inside .clickable-card
        // But doing it with regex could be slightly messy. 
        // We can just find cursor: pointer; and replace it if we are sure, 
        // but it might break other things (like real buttons).
        // Let's replace:
        content = content.replace(/\.clickable-card\s*{[^}]*cursor:\s*pointer;/g, (match) => {
           return match.replace(/cursor:\s*pointer;/, '');
        });

        // Some might be formatted slightly differently:
        if (content.includes('.clickable-card {') && content.includes('cursor: pointer;')) {
           // We will just do a simple replacement if it's there
           const regex = /(\.clickable-card\s*\{[^}]*?)cursor:\s*pointer;?/g;
           content = content.replace(regex, '$1');
        }

        if (content !== original) {
          fs.writeFileSync(fullPath, content);
          console.log('Updated SCSS:', fullPath);
        }
      }
    }
  }
}

processDir(path.join(__dirname, 'src/app/modules'));
