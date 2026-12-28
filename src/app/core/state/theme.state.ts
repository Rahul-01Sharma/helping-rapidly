import { signal, computed } from '@angular/core';
import { ThemeMode } from '../enums/app.enums';

export class ThemeState {
  private readonly _themeMode = signal<ThemeMode>(this.getStoredTheme());
  readonly themeMode = computed(() => this._themeMode());
  readonly isDark = computed(() => {
    if (this._themeMode() === ThemeMode.SYSTEM) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return this._themeMode() === ThemeMode.DARK;
  });

  setTheme(mode: ThemeMode): void {
    this._themeMode.set(mode);
    localStorage.setItem('rh_theme', mode);
    this.applyTheme();
  }

  private getStoredTheme(): ThemeMode {
    const stored = localStorage.getItem('rh_theme') as ThemeMode | null;
    return stored ?? ThemeMode.LIGHT;
  }

  private applyTheme(): void {
    const html = document.documentElement;
    if (this.isDark()) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }

  init(): void {
    this.applyTheme();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (this._themeMode() === ThemeMode.SYSTEM) {
        this.applyTheme();
      }
    });
  }
}
