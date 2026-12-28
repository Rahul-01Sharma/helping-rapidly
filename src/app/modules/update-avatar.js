const fs = require('fs');

const htmlPath = 'employee-management/dialogs/user-dialog.html';
let html = fs.readFileSync(htmlPath, 'utf8');

html = html.replace(/<div class="avatar">[\s\S]*?<\/div>/, `<div class="avatar" [class.editable]="!isViewMode" (click)="!isViewMode && fileInput.click()" title="Change profile photo" aria-label="Change profile photo">
                @if (profilePreview()) {
                  <img [src]="profilePreview()" alt="Profile photo" />
                } @else {
                  <mat-icon class="default-icon">person</mat-icon>
                }
                @if (!isViewMode) {
                  <div class="camera-overlay">
                    <mat-icon>photo_camera</mat-icon>
                  </div>
                }
              </div>`);

html = html.replace(/<button mat-stroked-button type="button" class="upload-btn"[\s\S]*?<\/button>/, '');

fs.writeFileSync(htmlPath, html);

const scssPath = 'employee-management/dialogs/user-dialog.scss';
let scss = fs.readFileSync(scssPath, 'utf8');

if (!scss.includes('.camera-overlay')) {
    scss += `
.avatar {
  position: relative;
  &.editable {
    cursor: pointer;
    &:hover .camera-overlay {
      opacity: 1;
    }
  }
}
.camera-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
  mat-icon {
    color: white;
    font-size: 24px;
    width: 24px;
    height: 24px;
  }
}
`;
    fs.writeFileSync(scssPath, scss);
}

console.log('Modified avatar in user-dialog');
