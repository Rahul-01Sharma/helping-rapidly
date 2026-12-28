import { Component, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { APP_CONFIG } from '../../../core/config/app.config';
import { FileService } from '../../../services/file.service';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Image picker bound to a form control holding the image URL.
 * The file is uploaded straight away through the existing File upload API and the returned URL becomes the value.
 */
@Component({
  selector: 'app-image-upload-field',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageUploadField), multi: true }],
  template: `
    <div class="upload-field">
      <span class="upload-label">{{ label() }}</span>
      <div class="upload-box">
        <div class="preview-box">
          @if (uploading()) {
            <mat-spinner diameter="28"></mat-spinner>
          } @else if (url() && !previewFailed()) {
            <img [src]="resolveImageUrl(url())" [alt]="label()" (error)="previewFailed.set(true)" />
          } @else if (url()) {
            <mat-icon aria-label="Image unavailable">broken_image</mat-icon>
          } @else {
            <mat-icon class="placeholder-icon">image</mat-icon>
          }
        </div>

        <div class="upload-actions">
          <button mat-stroked-button type="button" (click)="fileInput.click()" [disabled]="uploading() || disabled()">
            <mat-icon>cloud_upload</mat-icon>
            <span>{{ url() ? 'Change Image' : 'Upload Image' }}</span>
          </button>
          @if (url() && !uploading()) {
            <button mat-button type="button" color="warn" (click)="remove()" [disabled]="disabled()">
              <mat-icon>delete</mat-icon>
              <span>Remove</span>
            </button>
          }
          <input #fileInput type="file" [accept]="acceptedTypes.join(',')" hidden (change)="onFileSelected($event)" />
          @if (error()) {
            <p class="upload-hint error">{{ error() }}</p>
          } @else {
            <p class="upload-hint">PNG or JPG, up to 5 MB</p>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .upload-label { display: block; font-weight: 500; margin-bottom: 8px; color: #475569; }
    .upload-box {
      display: flex; align-items: center; gap: 16px;
      border: 1px dashed #cbd5e1; border-radius: 12px; padding: 16px; background-color: #f8fafc;
    }
    .preview-box {
      width: 96px; height: 96px; flex-shrink: 0; border-radius: 10px; overflow: hidden;
      border: 1px solid #e2e8f0; background-color: white;
      display: flex; align-items: center; justify-content: center;
    }
    .preview-box img { width: 100%; height: 100%; object-fit: contain; }
    .placeholder-icon { color: #cbd5e1; font-size: 36px; width: 36px; height: 36px; }
    .upload-actions { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
    .upload-actions button { border-radius: 8px; }
    .upload-hint { font-size: 12px; color: #64748b; margin: 0; }
    .upload-hint.error { color: #dc2626; font-weight: 500; }
  `]
})
export class ImageUploadField implements ControlValueAccessor {
  private fileService = inject(FileService);
  private config = inject(APP_CONFIG);

  label = input('Image');
  /** Storage folder passed to the upload API. */
  prefix = input('general');
  /** Emits while an upload is in progress so the host can block saving. */
  uploadingChange = output<boolean>();

  // The File upload API accepts only these image formats.
  readonly acceptedTypes = ['image/png', 'image/jpeg'];

  url = signal('');
  uploading = signal(false);
  disabled = signal(false);
  previewFailed = signal(false);
  error = signal('');

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.url.set(value || '');
    this.previewFailed.set(false);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  resolveImageUrl(url: string): string {
    const path = url.trim();
    if (!path || /^(https?:|blob:|data:)/i.test(path)) return path;
    const base = this.config.apiBaseUrl.replace(/\/api\/?$/i, '').replace(/\/$/, '');
    return `${base}/${path.replace(/^\/+/, '')}`;
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = '';
    if (!file) return;

    this.error.set('');
    if (!this.acceptedTypes.includes(file.type)) {
      this.error.set('Please choose a PNG or JPG image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.error.set('Image must be 5 MB or smaller.');
      return;
    }

    this.setUploading(true);
    this.fileService.uploadFile(file, this.prefix()).subscribe({
      next: (res) => {
        this.setUploading(false);
        if (res?.success && res.url) {
          this.setValue(res.url);
        } else {
          this.error.set('Upload failed. Please try again.');
        }
      },
      error: () => {
        this.setUploading(false);
        this.error.set('Upload failed. Please try again.');
      }
    });
  }

  remove(): void {
    this.error.set('');
    this.setValue('');
  }

  private setValue(value: string): void {
    this.url.set(value);
    this.previewFailed.set(false);
    this.onChange(value);
    this.onTouched();
  }

  private setUploading(value: boolean): void {
    this.uploading.set(value);
    this.uploadingChange.emit(value);
  }
}
