const fs = require('fs');
const glob = require('glob');

const files = glob.sync('src/app/**/*.ts');

for (const file of files) {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Check if component has onResetFilters or onFilterReset
    if (content.includes('onResetFilters()') || content.includes('onFilterReset()')) {
        // If it resets activeFilters, we should also reset searchQuery, searchTerm, activeCard
        const resetMethodRegex = /(onResetFilters|onFilterReset)\(\)\s*\{([\s\S]*?)\}/;
        const match = content.match(resetMethodRegex);
        if (match) {
            let body = match[2];
            let newBody = body;
            
            if (content.includes('searchQuery.set') && !body.includes('searchQuery.set')) {
                newBody = `\n    this.searchQuery.set('');` + newBody;
            }
            if (content.includes('searchTerm.set') && !body.includes('searchTerm.set')) {
                newBody = `\n    this.searchTerm.set('');` + newBody;
            }
            if (content.includes('activeCard.set') && !body.includes('activeCard.set')) {
                newBody = `\n    this.activeCard.set('');` + newBody;
            }
            
            if (newBody !== body) {
                content = content.replace(match[0], `${match[1]}() {${newBody}}`);
                changed = true;
            }
        }

        // Add hasExternalFilters computed property
        if (!content.includes('hasExternalFilters') && content.includes('@Component')) {
            // Find where to insert it, maybe after activeFilters
            let insertStr = '';
            if (content.includes('searchQuery = signal') || content.includes('searchTerm = signal') || content.includes('activeCard = signal')) {
                insertStr += `\n  hasExternalFilters = computed(() => { return `;
                let conds = [];
                if (content.includes('searchQuery = signal')) conds.push(`(this.searchQuery() || '') !== ''`);
                if (content.includes('searchTerm = signal')) conds.push(`(this.searchTerm() || '') !== ''`);
                if (content.includes('activeCard = signal')) conds.push(`(this.activeCard() || '') !== ''`);
                insertStr += conds.join(' || ') + `; });\n`;
                
                content = content.replace(/activeFilters = signal<Record<string, any>>\(\{\}\);/, `activeFilters = signal<Record<string, any>>({});${insertStr}`);
                changed = true;
            }
        }
    }
    
    if (changed) {
        fs.writeFileSync(file, content);
    }
}

const htmlFiles = glob.sync('src/app/**/*.html');
for (const file of htmlFiles) {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Make sure app-search-bar has [value]
    if (content.includes('<app-search-bar') && !content.includes('[value]="')) {
        let valStr = '';
        if (fs.readFileSync(file.replace('.html', '.ts'), 'utf8').includes('searchQuery = signal')) valStr = '[value]="searchQuery()" ';
        else if (fs.readFileSync(file.replace('.html', '.ts'), 'utf8').includes('searchTerm = signal')) valStr = '[value]="searchTerm()" ';
        
        if (valStr) {
            content = content.replace(/<app-search-bar\s/, `<app-search-bar ${valStr}`);
            changed = true;
        }
    }
    
    // Make sure app-filter-panel receives hasExternalFilters if it exists in TS
    if (content.includes('<app-filter-panel') && !content.includes('[hasExternalFilters]="hasExternalFilters()"')) {
        const tsContent = fs.readFileSync(file.replace('.html', '.ts'), 'utf8');
        if (tsContent.includes('hasExternalFilters = computed')) {
            content = content.replace(/<app-filter-panel\s/, `<app-filter-panel [hasExternalFilters]="hasExternalFilters()" `);
            changed = true;
        }
    }

    if (changed) {
        fs.writeFileSync(file, content);
    }
}
console.log('Fixed filters globally');
