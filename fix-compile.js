const fs = require('fs');
const path = 'src/app/modules/user-management/pages/user-management/user-management.ts';
let ts = fs.readFileSync(path, 'utf8');

ts = ts.replace('{ ...cards[0], value: stats.customers },', '{ ...cards[0], value: stats.totalUsers },');
ts = ts.replace('{ ...cards[1], value: stats.workers },', '{ ...cards[1], value: stats.activeUsers },');
ts = ts.replace('{ ...cards[2], value: stats.management },', '{ ...cards[2], value: stats.admins },');

fs.writeFileSync(path, ts);
console.log('Fixed user-management.ts compilation errors!');
