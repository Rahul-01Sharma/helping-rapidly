const fs = require('fs');
let sidebar = fs.readFileSync('src/app/layouts/sidebar/sidebar.ts', 'utf8');
sidebar = sidebar.replace(/'Reviews & Ratings': 'dashboard',/, ""); 
fs.writeFileSync('src/app/layouts/sidebar/sidebar.ts', sidebar);
