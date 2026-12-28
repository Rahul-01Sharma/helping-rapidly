import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ServiceDialog } from './service-dialog';
import { ServiceTypeService } from '../../../../services/service-type.service';
import { APP_CONFIG } from '../../../../core/config/app.config';

describe('Edit service image preview', () => {
  let dialog: ServiceDialog;
  const close = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('URL', class extends URL {
      static override createObjectURL = vi.fn(() => 'blob:preview');
      static override revokeObjectURL = vi.fn();
    });
    close.mockClear();
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: { serviceItem: {
        id: '1', serviceTypeId: 'type', name: 'Repair', description: 'Repair AC',
        imageUrl: '/uploads/services/image.jpg',
      } } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: ServiceTypeService, useValue: { getServiceTypesWithQuery: () => of({ succeeded: true, data: { data: [] } }) } },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: 'https://api.example.test/api/' } },
    ] });
    dialog = TestBed.runInInjectionContext(() => new ServiceDialog());
    dialog.ngOnInit();
  });
  afterEach(() => { dialog.ngOnDestroy(); vi.unstubAllGlobals(); });

  it('resolves saved uploads against the API host', () => {
    expect(dialog.previewUrl).toBe('https://api.example.test/uploads/services/image.jpg');
    expect(dialog.resolveImageUrl('uploads/image.jpg')).toBe('https://api.example.test/uploads/image.jpg');
    expect(dialog.resolveImageUrl('https://cdn.example.test/image.jpg')).toBe('https://cdn.example.test/image.jpg');
    expect(dialog.resolveImageUrl(' ')).toBe('');
  });

  it('previews a new file and releases object URLs when replaced or closed', () => {
    const file = new File(['image'], 'image.png', { type: 'image/png' });
    dialog.previewFailed.set(true);
    dialog.onFileSelected({ target: { files: [file] } });
    expect(dialog.previewUrl).toBe('blob:preview');
    expect(dialog.selectedFile).toBe(file);
    expect(dialog.previewFailed()).toBe(false);
    dialog.onFileSelected({ target: { files: [file] } });
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    dialog.ngOnDestroy();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('rejects non-images without losing the existing preview', () => {
    dialog.onFileSelected({ target: { files: [new File(['text'], 'notes.txt', { type: 'text/plain' })], value: '' } });
    expect(dialog.fileError).toBe('Please choose an image file.');
    expect(dialog.previewUrl).toBe('https://api.example.test/uploads/services/image.jpg');
  });

  it('preserves the original stored image path when saving without replacement', () => {
    dialog.onSubmit();
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: '/uploads/services/image.jpg', image: null }));
  });
});
