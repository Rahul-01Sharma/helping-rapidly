const fs = require('fs');
const zonesFile = 'src/app/modules/service/tabs/service-zones-tab/service-zones-tab.ts';
let content = fs.readFileSync(zonesFile, 'utf8');
content = content.replace(/catch \(err\) \{/g, "catch (err: any) {");
fs.writeFileSync(zonesFile, content);

// Also check subscribe err unknown? No, subscribe is `error: (err) =>` which is fine, but I replaced `(err) => console.error(err)` and TypeScript was fine with that. But wait, in `service-content-tab.ts`:
// `error: (err) => console.error(err)`
// Is it fine? Yes, console.error takes any/unknown.
// What about `this.toast.error(res.messages?.join(', ') || 'Error')`? `res` is explicitly typed if `next: (res: any) =>` or just inferred.
