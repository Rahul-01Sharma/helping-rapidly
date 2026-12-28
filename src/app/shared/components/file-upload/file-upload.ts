import { Component, signal, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FileUploadService } from '../../../services/api-services';

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
}

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule, MatProgressBarModule],
  template: `
    <div class="file-upload-zone"
         [class.drag-over]="isDragOver()"
         (dragover)="onDragOver($event)"
         (dragleave)="onDragLeave()"
         (drop)="onDrop($event)">
      <mat-icon class="upload-icon">cloud_upload</mat-icon>
      <p class="upload-text">Drag & drop files here or</p>
      <button mat-stroked-button (click)="fileInput.click()">
        <mat-icon>attach_file</mat-icon> Browse Files
      </button>
      <input #fileInput type="file" hidden
             [multiple]="multiple()"
             [accept]="accept()"
             (change)="onFileSelected($event)" />
      @if (maxSizeMb()) {
        <p class="upload-hint">Max size: {{ maxSizeMb() }}MB per file</p>
      }
      @if (validationError()) {
        <p class="upload-error" role="alert">{{ validationError() }}</p>
      }
    </div>
    @if (files().length > 0) {
      <div class="file-list">
        @for (f of files(); track f.id) {
          <div class="file-item" [class]="'status-' + f.status">
            <mat-icon class="file-icon">{{ getFileIcon(f.type) }}</mat-icon>
            <div class="file-info">
              <span class="file-name">{{ f.name }}</span>
              <span class="file-size">{{ formatSize(f.size) }}</span>
            </div>
            @if (f.status === 'uploading') {
              <mat-progress-bar mode="determinate" [value]="f.progress"></mat-progress-bar>
            }
            @if (f.status === 'success') {
              <mat-icon class="status-icon success">check_circle</mat-icon>
            }
            @if (f.status === 'error') {
              <mat-icon class="status-icon error">error</mat-icon>
            }
            <button mat-icon-button (click)="removeFile(f.id)" class="remove-btn">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .file-upload-zone {
      border: 2px dashed #ccc;
      border-radius: 12px;
      padding: 32px;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
      background: rgba(0,0,0,0.02);
    }
    .file-upload-zone.drag-over {
      border-color: #1976d2;
      background: rgba(25,118,210,0.05);
    }
    .upload-icon { font-size: 48px; width: 48px; height: 48px; color: #1976d2; }
    .upload-text { margin: 8px 0; color: #666; }
    .upload-hint { font-size: 12px; color: #999; margin-top: 8px; }
    .upload-error { font-size: 12px; color: #dc2626; margin: 6px 0 0; font-weight: 500; }
    .file-list { margin-top: 16px; }
    .file-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 12px;
      border-radius: 8px;
      margin-bottom: 8px;
      background: rgba(0,0,0,0.03);
    }
    .file-icon { color: #666; }
    .file-info { flex: 1; display: flex; flex-direction: column; }
    .file-name { font-weight: 500; font-size: 14px; }
    .file-size { font-size: 12px; color: #999; }
    .status-icon.success { color: #4caf50; }
    .status-icon.error { color: #f44336; }
    .remove-btn { margin-left: auto; }
    mat-progress-bar { flex: 1; }
  `],
})
export class FileUploadComponent {
  private uploadService = inject(FileUploadService);

  multiple = input(false);
  accept = input('*/*');
  maxSizeMb = input(5);
  maxFiles = input(5);

  filesUploaded = output<UploadedFile[]>();

  files = signal<UploadedFile[]>([]);
  isDragOver = signal(false);
  validationError = signal('');

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(): void {
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files) this.handleFiles(files);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) this.handleFiles(input.files);
    input.value = '';
  }

  removeFile(id: string): void {
    this.files.update(f => f.filter(file => file.id !== id));
    this.filesUploaded.emit(this.files());
  }

  private handleFiles(fileList: FileList): void {
    const newFiles = Array.from(fileList);
    const current = this.files();
    this.validationError.set('');

    if (current.length + newFiles.length > this.maxFiles()) {
      this.validationError.set(`Maximum ${this.maxFiles()} files allowed.`);
      return;
    }

    for (const file of newFiles) {
      if (this.maxSizeMb() && file.size > this.maxSizeMb() * 1024 * 1024) {
        this.validationError.set(`${file.name} must be ${this.maxSizeMb()} MB or smaller.`);
        continue;
      }

      const uploadedFile: UploadedFile = {
        id: crypto.randomUUID(),
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: 'uploading',
      };

      this.files.update(f => [...f, uploadedFile]);
      this.uploadFile(file, uploadedFile.id);
    }
  }

  private async uploadFile(file: File, id: string): Promise<void> {
    try {
      this.updateFile(id, { progress: 50, status: 'uploading' });
      const result = await this.uploadService.upload(file);
      this.updateFile(id, { progress: 100, status: 'success', url: result?.url || result?.path });
    } catch {
      this.updateFile(id, { progress: 0, status: 'error' });
    }
    this.filesUploaded.emit(this.files());
  }

  private updateFile(id: string, update: Partial<UploadedFile>): void {
    this.files.update(files =>
      files.map(f => f.id === id ? { ...f, ...update } : f)
    );
  }

  getFileIcon(type: string): string {
    if (type.startsWith('image/')) return 'image';
    if (type.startsWith('video/')) return 'video_file';
    if (type.includes('pdf')) return 'picture_as_pdf';
    if (type.includes('spreadsheet') || type.includes('excel')) return 'table_chart';
    if (type.includes('document') || type.includes('word')) return 'description';
    return 'insert_drive_file';
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
}
