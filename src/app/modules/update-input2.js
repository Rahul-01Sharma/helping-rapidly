const fs = require('fs');
const tsPath = 'employee-management/dialogs/user-dialog.ts';
let ts = fs.readFileSync(tsPath, 'utf8');

ts = ts.replace(/import \{ Component, OnInit, inject, signal \} from '@angular\/core';/, "import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';");

ts = ts.replace(/export class UserDialog implements OnInit \{/, "export class UserDialog implements OnInit {\n  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;\n  onAvatarClick() {\n    if (!this.data.isViewMode && this.fileInputRef) {\n      this.fileInputRef.nativeElement.click();\n    }\n  }");

fs.writeFileSync(tsPath, ts);

const htmlPath = 'employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/\(click\)="!isViewMode && fileInput\.click\(\)"/, '(click)="onAvatarClick()"');
fs.writeFileSync(htmlPath, html);
console.log('Fixed fileInput');
