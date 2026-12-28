import { personOptionLabel } from './person-option-label';

describe('Person dropdown labels', () => {
  it('combines a trimmed name and phone', () => {
    expect(personOptionLabel({ firstName: '  Sandeep ', lastName: null, phoneNumber: '1234567890' })).toBe('Sandeep — 1234567890');
  });
  it('does not duplicate a phone already used as part of the name', () => {
    expect(personOptionLabel({ firstName: 'Customer', lastName: '1234567890', phoneNumber: '1234567890' })).toBe('Customer 1234567890');
  });
  it('uses contact information for missing names', () => {
    expect(personOptionLabel({ firstName: ' ', phoneNumber: '1234567890' })).toBe('Customer — 1234567890');
    expect(personOptionLabel({ email: 'contact@example.test' })).toBe('contact@example.test');
  });
  it('never returns a blank label for an incomplete profile', () => {
    expect(personOptionLabel({ firstName: '', lastName: null })).toBe('Unnamed customer');
    expect(personOptionLabel({}, 'Worker')).toBe('Unnamed worker');
  });
});
