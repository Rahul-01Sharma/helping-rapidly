const fs = require('fs');

const files = [
  'src/app/modules/booking-management/pages/booking-management/booking-management',
  'src/app/modules/dispatch-engine/pages/dispatch-engine/dispatch-engine',
  'src/app/modules/product-catalog/pages/product-list',
  'src/app/modules/supplier-management/pages/supplier-management/supplier-management',
  'src/app/modules/trust-safety/pages/trust-safety/trust-safety'
];

files.forEach(base => {
  const htmlPath = base + '.html';
  const tsPath = base + '.ts';
  const scssPath = base + '.scss';

  if (!fs.existsSync(htmlPath)) {
      console.log('Not found:', htmlPath);
      return;
  }

  // 1. Update HTML
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (!html.includes('isFiltersExpanded()')) {
    html = html.replace(/<div class="filter-header">/, '<div class="filter-header" (click)="toggleFilters()">');
    
    const actionsMatch = html.match(/<div class="filter-actions">([\s\S]*?)<\/div>/);
    let actionsInner = '';
    if (actionsMatch) {
       actionsInner = actionsMatch[1];
       html = html.replace(/<div class="filter-actions">([\s\S]*?)<\/div>/, `<div class="flex items-center gap-2"><mat-icon class="text-gray-500 toggle-arrow">{{ isFiltersExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon></div>`);
    }

    html = html.replace(/<div class="filter-grid">/, `<div class="filter-content-wrapper" [class.expanded]="isFiltersExpanded()">\n    <div class="filter-grid">`);
    
    // Replace the closing div of filter-panel (which is immediately followed by something like <mat-card, <div class="page-toolbar, <app-data-table)
    // To be safe, we find `<div class="filter-panel">\n  ...\n  </div>\n`
    // We can just find the LAST `</div>` before the `<mat-card` or `<div class="page-toolbar`
    
    html = html.replace(/(<\/div>\s*)(?=\n\s*(?:<div class="page-toolbar|<mat-card|<\/div>\n\s*<mat-card|<\/div>\n\s*<div class="page-toolbar|<\/div>\s*$))/, 
    `  <div class="filter-actions-footer" style="display: flex; justify-content: flex-end; gap: 12px; padding: 0 20px 20px 20px;">${actionsInner}</div>\n    </div>\n$1`);
    
    fs.writeFileSync(htmlPath, html);
    console.log('Updated HTML for', base);
  }

  // 2. Update TS
  let ts = fs.readFileSync(tsPath, 'utf8');
  if (!ts.includes('isFiltersExpanded')) {
    if (!ts.includes('signal,')) {
      ts = ts.replace(/import { Component, /, 'import { Component, signal, ');
    } else if (!ts.match(/signal\b/)) {
      ts = ts.replace(/import { Component /, 'import { Component, signal ');
    }
    
    ts = ts.replace(/export class .*? {/, (match) => {
      return match + `\n  isFiltersExpanded = signal(false);\n  toggleFilters() { this.isFiltersExpanded.set(!this.isFiltersExpanded()); }\n`;
    });
    fs.writeFileSync(tsPath, ts);
    console.log('Updated TS for', base);
  }

  // 3. Update SCSS
  if (fs.existsSync(scssPath)) {
    let scss = fs.readFileSync(scssPath, 'utf8');
    if (!scss.includes('.filter-content-wrapper')) {
      scss = scss.replace(/\.filter-header {([\s\S]*?)}/, `.filter-header {$1  cursor: pointer;\n  user-select: none;\n  transition: background-color 0.2s;\n  &:hover { background-color: #f8fafc; }\n}`);
      scss = scss.replace(/\.filter-grid {/, `.filter-content-wrapper {\n    max-height: 0;\n    overflow: hidden;\n    transition: max-height 0.3s ease-in-out;\n    &.expanded {\n      max-height: 800px;\n    }\n  }\n\n  .filter-grid {`);
      fs.writeFileSync(scssPath, scss);
      console.log('Updated SCSS for', base);
    }
  }
});
