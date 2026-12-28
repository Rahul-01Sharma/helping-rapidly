export interface PersonOption {
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
}

/** Never render an empty option when a customer/worker has an incomplete profile. */
export function personOptionLabel(person: PersonOption, role = 'Customer'): string {
  const name = [person.firstName?.trim(), person.lastName?.trim()].filter(Boolean).join(' ');
  const phone = person.phoneNumber?.trim();
  const email = person.email?.trim();
  if (name) return phone && !name.includes(phone) ? `${name} — ${phone}` : name;
  if (phone) return `${role} — ${phone}`;
  if (email) return email;
  return `Unnamed ${role.toLowerCase()}`;
}
