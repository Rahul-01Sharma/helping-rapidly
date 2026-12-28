const { Project, SyntaxKind } = require('ts-morph');
const project = new Project();
project.addSourceFilesAtPaths('src/app/modules/**/*.ts');

let removedErrorToasts = 0;
let addedSuccessToasts = 0;

for (const sourceFile of project.getSourceFiles()) {
    let modified = false;
    const hasToastProperty = sourceFile.getText().includes('toast.') || sourceFile.getText().includes('toastService.');

    // Remove redundant this.toast.error inside subscribe error handlers
    sourceFile.forEachDescendant(node => {
        if (node.getKind() === SyntaxKind.PropertyAssignment) {
            const prop = node;
            if (prop.getName() === 'error') {
                const init = prop.getInitializer();
                if (init && (init.getKind() === SyntaxKind.ArrowFunction || init.getKind() === SyntaxKind.FunctionExpression)) {
                    const body = init.getBody();
                    if (body && body.getKind() === SyntaxKind.Block) {
                        const stmts = body.getStatements();
                        const stmtsToRemove = [];
                        stmts.forEach(stmt => {
                            if (stmt.getKind() === SyntaxKind.ExpressionStatement) {
                                const expr = stmt.getExpression();
                                if (expr.getKind() === SyntaxKind.CallExpression) {
                                    const text = expr.getText();
                                    if (text.includes('toast.error') || text.includes('toastService.error')) {
                                        stmtsToRemove.push(stmt);
                                    }
                                }
                            }
                        });
                        if (stmtsToRemove.length > 0) {
                            stmtsToRemove.forEach(stmt => stmt.remove());
                            modified = true;
                            removedErrorToasts += stmtsToRemove.length;
                        }
                    } else if (body && body.getKind() === SyntaxKind.CallExpression) {
                        const text = body.getText();
                        if (text.includes('toast.error') || text.includes('toastService.error')) {
                            // Convert to empty block
                            init.setBodyText('{}');
                            modified = true;
                            removedErrorToasts++;
                        }
                    }
                }
            }
        }
    });

    if (modified) {
        sourceFile.saveSync();
    }
}

console.log('Removed redundant error toasts:', removedErrorToasts);
console.log('Added missing success toasts:', addedSuccessToasts);
