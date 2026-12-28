import { CdkConnectedOverlay } from '@angular/cdk/overlay';
import { afterEveryRender, AfterContentInit, Input, Component, DestroyRef, ElementRef, ViewChild, inject } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/** Shared search and bulk selection for Material multiselect dropdowns. */
@Component({
  selector: 'app-multiselect-tools',
  standalone: true,
  template: `
    <div class="search" (click)="$event.stopPropagation()" (keydown)="onKeydown($event)">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
      <input #search type="search" [value]="query" [placeholder]="'Search ' + label.toLowerCase()"
        [attr.aria-label]="'Search ' + label.toLowerCase()" (input)="filter($any($event.target).value)" />
    </div>
    @if (select.multiple) {
      <button type="button" class="all" [attr.aria-label]="(allSelected ? 'Clear all ' : 'Select all ') + label"
        [attr.aria-pressed]="allSelected" (click)="toggleAll($event)" (keydown)="onKeydown($event)">
        <span>{{ allSelected ? 'Clear all' : 'Select all' }}</span><span class="selection-count">{{ selectedCount }} selected</span>
      </button>
    }
    @if (noResults) { <div class="empty" role="status">No matches found</div> }
  `,
  styles: `
    :host { display: block; position: sticky; top: -6px; z-index: 2; padding: 8px 10px 0; background: var(--dropdown-bg, #fff); color: var(--dropdown-text, #334155); border-bottom: 1px solid var(--dropdown-border, #e2e8f0); }
    .search { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 1px solid var(--dropdown-border, #e2e8f0); border-radius: 7px; background: var(--dropdown-search, #f8fafc); color: #94a3b8; }
    .search svg { width: 16px; height: 16px; flex-shrink: 0; }
    input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; font-size: 13px; line-height: 20px; color: var(--dropdown-text, #334155); }
    input::placeholder { color: #94a3b8; }
    .search { margin-bottom: 6px; }
    .search:focus-within { border-color: #e60000; box-shadow: 0 0 0 2px rgba(230,0,0,.07); }
    .all { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 36px; border: 0; padding: 6px 2px; text-align: left; background: transparent; color: var(--dropdown-accent, #cc0000); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
    .all:hover { text-decoration: underline; }
    .all:focus-visible { outline: 2px solid #e60000; outline-offset: -2px; border-radius: 4px; }
    .selection-count { color: #94a3b8; font-size: 11px; font-weight: 400; text-decoration: none; }
    .empty { padding: 14px 2px; color: #94a3b8; font-size: 13px; }
  `,
})
export class MultiselectTools implements AfterContentInit {
  readonly select = inject(MatSelect);

  // Selecting a filter can add chips above the field and move its anchor.
  // Reposition after rendering so the open panel never covers the new value.
  private lastAnchor = '';
  private readonly reposition = afterEveryRender(() => {
    if (!this.select.panelOpen) { this.lastAnchor = ''; return; }
    const rect = this.select.trigger.nativeElement.getBoundingClientRect();
    const anchor = [rect.x, rect.y, rect.width, rect.height].join(',');
    if (anchor !== this.lastAnchor) {
      this.lastAnchor = anchor;
      // Material does not expose a public reposition method.
      const overlay = (this.select as unknown as { _overlayDir: CdkConnectedOverlay })._overlayDir;
      overlay.overlayRef?.updatePosition();
    }
  });
  private readonly destroyRef = inject(DestroyRef);
  @Input() label = 'options';
  @ViewChild('search') search?: ElementRef<HTMLInputElement>;
  query = '';
  noResults = false;
  private hidden = new Map<MatOption, boolean>();


  get selectedCount(): number {
    return this.select.options?.filter(option => option.selected).length || 0;
  }

  get allSelected(): boolean {
    const options = this.select.options?.filter(o => !(this.hidden.get(o) ?? o.disabled)) || [];
    return options.length > 0 && options.every(o => o.selected);
  }

  ngAfterContentInit(): void {
    this.select.openedChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(open => {
      this.filter('');
      if (open) {

        setTimeout(() => { if (!this.destroyRef.destroyed && this.select.panelOpen) this.search?.nativeElement.focus(); });
      }
    });
    this.select.options.changes.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.filter(this.query));
    this.destroyRef.onDestroy(() => this.restore());
  }

  private restore(): void {
    for (const [option, disabled] of this.hidden) {
      option.disabled = disabled;
      option._getHostElement().style.removeProperty('display');
    }
    this.hidden.clear();
  }

  filter(query: string): void {
    this.restore();
    this.query = query;
    const term = query.trim().toLocaleLowerCase();
    let matches = 0;
    this.select.options.forEach(option => {
      if (option.viewValue.toLocaleLowerCase().includes(term)) { matches++; return; }
      this.hidden.set(option, option.disabled);
      option.disabled = true;
      option._getHostElement().style.setProperty('display', 'none');
    });
    this.noResults = matches === 0;
  }

  toggleAll(event: Event): void {
    event.stopPropagation();
    const clear = this.allSelected;
    this.filter('');
    this.select.options.forEach(option => {
      if (!option.disabled) clear ? option.deselect() : option.select();
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Tab') return;
    event.stopPropagation();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.select.focus();
    }
  }
}

