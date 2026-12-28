import { Component, ViewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { describe, it, expect } from 'vitest';
import { MultiselectTools } from './multiselect-tools';

@Component({ standalone: true, imports: [MatSelectModule, MatFormFieldModule, MultiselectTools], template: `
  <mat-form-field><mat-label>Clusters</mat-label><mat-select multiple [value]="values" (selectionChange)="values = $event.value">
    <app-multiselect-tools label="Clusters" />
    <mat-option [value]="0">Bengal</mat-option>
    <mat-option [value]="1">Bihar</mat-option>
    <mat-option [value]="2" disabled>Delhi</mat-option>
  </mat-select></mat-form-field>` })
class Host { values = [0]; @ViewChild(MultiselectTools) tools!: MultiselectTools; }

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const select = fixture.debugElement.query(By.directive(MatSelect)).componentInstance as MatSelect;
  const tools = fixture.componentInstance.tools;
  return { fixture, select, tools };
}

describe('multiselect search and all action', () => {
  it('filters without losing selections and restores disabled options', () => {
    const { fixture, select, tools } = setup();
    tools.filter('BIHAR');
    expect(select.options.first._getHostElement().style.display).toBe('none');
    expect(select.value).toEqual([0]);
    tools.filter('missing');
    expect(tools.noResults).toBe(true);
    tools.filter('');
    expect(select.options.first.disabled).toBe(false);
    expect(select.options.last.disabled).toBe(true);
    fixture.destroy();
  });
  it('selects and clears all enabled values, including zero, while searching', () => {
    const { fixture, select, tools } = setup();
    tools.filter('Bihar');
    tools.toggleAll(new Event('click'));
    expect(select.value).toEqual([0, 1]);
    expect(fixture.componentInstance.values).toEqual([0, 1]);
    expect(tools.allSelected).toBe(true);
    tools.toggleAll(new Event('click'));
    expect(fixture.componentInstance.values).toEqual([]);
    fixture.destroy();
  });
  it('shows the field label and clears search when reopened', async () => {
    const { fixture, select, tools } = setup();
    select.open();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(tools.label).toBe('Clusters');
    tools.filter('Bihar');
    select.close();
    fixture.detectChanges();
    await fixture.whenStable();
    select.open();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(tools.query).toBe('');
    expect(select.options.first.disabled).toBe(false);
    fixture.destroy();
  });
});
