import { DestroyRef, ElementRef, NgZone, inject } from '@angular/core';

/**
 * Global "icon-only buttons" helper (used once, by AdminLayout).
 *
 * At or below `maxWidth` px every Material text button that has an icon + a text label
 * (Export Excel, Add New, Filters, Save ...) is marked with `data-icon-only`; styles.scss then
 * hides the label so only the icon is left. The label text becomes the button's tooltip
 * (title) and aria-label, so hovering shows what the button does.
 *
 * - Works for every page: no per-page markup is needed.
 * - Buttons that already have their own aria-label/title are left alone (they keep their own tooltip).
 * - Add `data-keep-label` to a button that must always show its text.
 * - Above `maxWidth` nothing is marked and everything it added is removed again.
 *
 * Call from a constructor / field initializer (needs an injection context).
 */
const BUTTONS =
  '.mat-mdc-button-base:not(.mat-mdc-icon-button):not(.mat-mdc-fab):not(.mat-mdc-mini-fab):not([data-keep-label])';
const MARK = 'data-icon-only';
const AUTO = 'data-auto-label';

export function enableIconOnlyButtons(maxWidth = 350): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function' || typeof MutationObserver === 'undefined') {
    return;
  }
  const host = inject(ElementRef).nativeElement as HTMLElement;
  const zone = inject(NgZone);
  const destroyRef = inject(DestroyRef);
  const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
  let applied = false;
  let frame = 0;

  const clear = () => {
    host.querySelectorAll<HTMLElement>(`[${MARK}]`).forEach(btn => {
      btn.removeAttribute(MARK);
      if (btn.hasAttribute(AUTO)) {
        btn.removeAttribute(AUTO);
        btn.removeAttribute('title');
        btn.removeAttribute('aria-label');
      }
    });
  };

  const sync = () => {
    frame = 0;
    if (!mq.matches) {
      if (applied) { clear(); applied = false; }
      return;
    }
    applied = true;
    host.querySelectorAll<HTMLElement>(BUTTONS).forEach(btn => {
      const label = btn.querySelector(':scope > .mdc-button__label');
      const icon = btn.querySelector(':scope > .mat-icon, :scope > .mat-mdc-progress-spinner');
      const text = label?.textContent?.trim();
      if (!label || !icon || !text) {
        btn.removeAttribute(MARK);
        return;
      }
      btn.setAttribute(MARK, '');
      const managed = btn.hasAttribute(AUTO);
      const labelledByPage = !managed && (btn.hasAttribute('title') || btn.hasAttribute('aria-label'));
      if (!labelledByPage) {
        btn.setAttribute(AUTO, '');
        btn.setAttribute('title', text);
        btn.setAttribute('aria-label', text);
      }
    });
  };

  const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };

  zone.runOutsideAngular(() => {
    const observer = new MutationObserver(schedule);
    // attributes are not observed on purpose: this helper only writes attributes.
    observer.observe(host, { childList: true, subtree: true, characterData: true });
    mq.addEventListener('change', schedule);
    schedule();
    destroyRef.onDestroy(() => {
      observer.disconnect();
      mq.removeEventListener('change', schedule);
      if (frame) cancelAnimationFrame(frame);
    });
  });
}

/**
 * Page-header buttons on phones.
 *
 * At or below `maxWidth` px (default 640) styles.scss shows only the icon of the buttons in
 * `.page-heading__actions` (Export Excel, Export PDF, Add New ...). This helper gives those buttons
 * a tooltip (title) and aria-label taken from their text so the icon-only button is still labelled.
 * Buttons that already have their own title/aria-label are left alone. Everything it added is
 * removed again above `maxWidth`.
 *
 * Call from a constructor / field initializer (needs an injection context).
 */
const HEADER_BUTTONS = '.page-heading__actions .mat-mdc-button-base:not([data-keep-label])';
const HEADER_AUTO = 'data-header-label';

export function enableHeaderButtonLabels(maxWidth = 640): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function' || typeof MutationObserver === 'undefined') {
    return;
  }
  const host = inject(ElementRef).nativeElement as HTMLElement;
  const zone = inject(NgZone);
  const destroyRef = inject(DestroyRef);
  const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
  // enableIconOnlyButtons() clears its own labels when crossing 350px; re-sync right after it.
  const mqSmall = window.matchMedia('(max-width: 350px)');
  let applied = false;
  let frame = 0;

  const clear = () => {
    host.querySelectorAll<HTMLElement>(`[${HEADER_AUTO}]`).forEach(btn => {
      btn.removeAttribute(HEADER_AUTO);
      btn.removeAttribute('title');
      btn.removeAttribute('aria-label');
    });
  };

  const sync = () => {
    frame = 0;
    if (!mq.matches) {
      if (applied) { clear(); applied = false; }
      return;
    }
    applied = true;
    host.querySelectorAll<HTMLElement>(HEADER_BUTTONS).forEach(btn => {
      const text = btn.querySelector(':scope > .mdc-button__label')?.textContent?.trim();
      const icon = btn.querySelector(':scope > .mat-icon');
      if (!text || !icon) return;
      const managed = btn.hasAttribute(HEADER_AUTO);
      const labelledByPage = !managed && (btn.hasAttribute('title') || btn.hasAttribute('aria-label'));
      if (labelledByPage) return;
      btn.setAttribute(HEADER_AUTO, '');
      btn.setAttribute('title', text);
      btn.setAttribute('aria-label', text);
    });
  };

  const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };

  zone.runOutsideAngular(() => {
    const observer = new MutationObserver(schedule);
    observer.observe(host, { childList: true, subtree: true, characterData: true });
    mq.addEventListener('change', schedule);
    mqSmall.addEventListener('change', schedule);
    schedule();
    destroyRef.onDestroy(() => {
      observer.disconnect();
      mq.removeEventListener('change', schedule);
      mqSmall.removeEventListener('change', schedule);
      if (frame) cancelAnimationFrame(frame);
    });
  });
}