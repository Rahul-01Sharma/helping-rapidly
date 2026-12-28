const fs = require('fs');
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
let noSuccessToastCount = 0;

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  
  // Find all subscribe blocks
  const subscribeRegex = /\.subscribe\(\s*\{([^}]+)\}/g;
  let match;
  while ((match = subscribeRegex.exec(content)) !== null) {
      const block = match[1];
      // Check if it's a mutation (by checking if the method called before .subscribe implies a mutation)
      // E.g., create, update, delete, save, submit, approve, reject
      const preContext = content.substring(Math.max(0, match.index - 50), match.index);
      const isMutation = /(create|update|delete|save|submit|approve|reject|activate|deactivate|assign|resolve|exportExcel|exportPdf)\w*\(/i.test(preContext);
      
      if (isMutation) {
          if (!block.includes('toast.success') && !block.includes('toastService.success')) {
              console.log('Missing success toast in:', file, 'Context:', preContext.trim());
              noSuccessToastCount++;
          }
      }
  }
}
console.log('Total mutations missing success toast:', noSuccessToastCount);
