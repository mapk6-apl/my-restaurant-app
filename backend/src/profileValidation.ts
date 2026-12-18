export function validEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalisePhone(phone: string) {
  const number = phone.replace(/[ -]/g, '');
  return /^\+?\d{7,15}$/.test(number) ? number : null;
}
