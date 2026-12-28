const fs = require('fs');

// Patch app.routes.ts
let routes = fs.readFileSync('src/app/app.routes.ts', 'utf8');
routes = routes.replace(/path: 'chat',/, "path: 'reviews',\n        loadChildren: () => import('./modules/reviews-management/routes'),\n      },\n      {\n        path: 'chat',");
fs.writeFileSync('src/app/app.routes.ts', routes);

// Patch sidebar.ts
let sidebar = fs.readFileSync('src/app/layouts/sidebar/sidebar.ts', 'utf8');
sidebar = sidebar.replace(/"Reviews & Ratings": "([^"]*)",/g, ""); // Clean if exists
sidebar = sidebar.replace(/'Suppliers': 'suppliers',/, "'Suppliers': 'suppliers',\n        'Reviews & Ratings': 'reviews',");
fs.writeFileSync('src/app/layouts/sidebar/sidebar.ts', sidebar);
