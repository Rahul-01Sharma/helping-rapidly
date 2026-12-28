import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = 'RapidHelp Admin';

  constructor() {
    this.enableZeroAsPlaceholder();
  }

  /**
   * Global behaviour for every <input type="number"> in the app:
   * when a field holds the default "0" and the user clicks into it, the 0 is
   * removed and shown as a placeholder instead, so digits can be typed directly.
   * If the user leaves the field empty, the 0 is put back (value stays 0).
   * Uses document-level listeners, so no per-form changes are needed.
   */
  private enableZeroAsPlaceholder(): void {
    const isNumber = (t: EventTarget | null): t is HTMLInputElement =>
      t instanceof HTMLInputElement && t.type === 'number';
    const notify = (el: HTMLInputElement) => el.dispatchEvent(new Event('input', { bubbles: true }));

    // Grey "placeholder look" for fields holding the default 0 (forms set values
    // programmatically, so a light periodic check keeps the class in sync).
    const sync = () =>
      document.querySelectorAll<HTMLInputElement>('input[type="number"]').forEach((i) =>
        i.classList.toggle('zero-ph', i.value.trim() !== '' && Number(i.value) === 0));
    setInterval(sync, 250);

    document.addEventListener('focusin', (e) => {
      const el = e.target;
      if (!isNumber(el) || el.readOnly || el.disabled) return;
      if (Number(el.value) === 0 && el.value.trim() !== '') {
        el.dataset['zeroCleared'] = '1';
        if (!el.placeholder) el.placeholder = '0';
        el.value = '';
        notify(el);
      }
    });

    document.addEventListener('focusout', (e) => {
      const el = e.target;
      if (!isNumber(el) || el.dataset['zeroCleared'] !== '1') return;
      delete el.dataset['zeroCleared'];
      if (el.value.trim() === '') {
        el.value = '0';
        notify(el);
      }
    });
  }
}