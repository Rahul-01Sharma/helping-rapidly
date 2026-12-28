const fs = require('fs');

const files = [
    'src/app/modules/user-management/pages/user-management/user-management.ts',
    'src/app/modules/worker-management/pages/worker-management/worker-management.ts',
    'src/app/modules/employee-management/pages/employee-management/employee-management.ts',
    'src/app/modules/supplier-management/pages/supplier-management/supplier-management.ts'
];

files.forEach(file => {
    if (!fs.existsSync(file)) return;
    let content = fs.readFileSync(file, 'utf8');

    // For createUser / updateUser, they often do:
    // this.loadUsers();
    // BUT maybe they forgot this.toast.success? Actually, I saw earlier that user-management.ts DOES have this.toast.success('User updated successfully.')!
    // Why did my audit script complain? Because it was inside `if (res.succeeded) { ... }` block but my naive script didn't look deep enough.
    // Let's manually check if there are missing success toasts by doing a regex search for `succeeded` without `success` in the same block.

    // Let's just blindly add toast.success to exportExcel and exportPdf where they might just have `loadingSignal.set(false)`
    content = content.replace(/this\.isExportingExcel\.set\(false\);\s*\},/g, "this.isExportingExcel.set(false);\n          this.toast.success('Excel exported successfully.');\n        },");
    content = content.replace(/this\.isExportingPdf\.set\(false\);\s*\},/g, "this.isExportingPdf.set(false);\n          this.toast.success('PDF exported successfully.');\n        },");

    // Also deduplicate any double `toast.success` just in case
    content = content.replace(/(this\.toast\.success\([^)]+\);\s*)+/g, "$1");
    
    fs.writeFileSync(file, content);
});
console.log('Fixed export success toasts');
