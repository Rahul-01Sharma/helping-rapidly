const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '../src/app/modules');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
    });
}

walkDir(appDir, function(filePath) {
    if (filePath.endsWith('.ts')) {
        let tsContent = fs.readFileSync(filePath, 'utf8');
        let modified = false;
        
        // Find column definitions like:
        // { columnDef: 'name', header: 'Name', cell: (row: any) => row.name }
        // and inject sortable: true
        
        let newTsContent = tsContent.replace(/\{\s*columnDef:\s*['"][^'"]+['"]\s*,\s*header:\s*['"][^'"]+['"][^}]+?\}/g, function(match) {
            // Check if sortable is already there
            if (match.includes('sortable:') || match.includes('isImage: true') || match.includes("header: 'Image'")) {
                return match; // Don't make images sortable
            }
            
            // Insert sortable: true before the closing bracket
            return match.replace(/\s*\}$/, ', sortable: true }');
        });
        
        if (newTsContent !== tsContent) {
            fs.writeFileSync(filePath, newTsContent, 'utf8');
            console.log("Added sortable: " + filePath);
        }
    }
});
