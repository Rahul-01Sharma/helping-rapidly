const fs = require('fs');

const headerPath = 'src/app/layouts/header/header.ts';
let headerCode = fs.readFileSync(headerPath, 'utf8');

// Inject ChangeDetectorRef
headerCode = headerCode.replace(/import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular\/core';/, 
  "import { Component, inject, OnInit, OnDestroy, signal, computed, ChangeDetectorRef } from '@angular/core';");

headerCode = headerCode.replace(/navState = inject\(NavigationState\);/, 
  "navState = inject(NavigationState);\n  cdr = inject(ChangeDetectorRef);");

// Fix messageReceived$ to call detectChanges
headerCode = headerCode.replace(
/this\.chatService\.messageReceived\$\s*\.pipe\(takeUntil\(this\.destroy\$\)\)\s*\.subscribe\(\(msg\) => {\s*if \(msg\) {\s*this\.loadChatUsers\(\);\s*}\s*}\);/,
	his.chatService.messageReceived$
        .pipe(takeUntil(this.destroy$))
        .subscribe((msg) => {
          if (msg) {
            this.loadChatUsers();
            this.cdr.detectChanges();
          }
        });
);

// Fix chatRead$ to call detectChanges
headerCode = headerCode.replace(
/this\.chatService\.chatRead\$\s*\.pipe\(takeUntil\(this\.destroy\$\)\)\s*\.subscribe\(\(\) => {\s*this\.loadChatUsers\(\);\s*}\);/,
	his.chatService.chatRead$
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          this.loadChatUsers();
          this.cdr.detectChanges();
        });
);

fs.writeFileSync(headerPath, headerCode);
console.log("Updated header.ts");
