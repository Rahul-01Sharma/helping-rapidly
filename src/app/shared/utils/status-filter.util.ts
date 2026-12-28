/** Keep legacy scalar filters and multi-choice selections compatible. */
export function statusValues(value: any): any[] {
  return (Array.isArray(value) ? value : [value]).filter(v => v !== '' && v != null);
}

export function matchesStatus(actual: any, selected: any): boolean {
  const values = statusValues(selected);
  return !values.length || values.some(v => String(v).toLowerCase() === String(actual).toLowerCase());
}

export function mapStatus(value: any, map: (value: any) => any): any {
  const values = statusValues(value).map(map).filter(v => v != null && !(typeof v === 'number' && Number.isNaN(v)));
  return values.length > 1 ? values : values[0];
}

/** Enum keys accepted as scalar fields by list/export endpoints. Lookup IDs are excluded. */
export function isEnumFilterKey(key: string): boolean {
  return /status$/i.test(key) || new Set([
    'role', 'department', 'location', 'category', 'complaintcategory', 'priority',
    'orgunittype', 'zonetype', 'paymentmethod', 'refundtype', 'month', 'region',
    'type', 'severity', 'impact', 'resolution', 'policecheck', 'skillcert', 'backgroundcheck',
  ]).has(key.toLowerCase());
}
