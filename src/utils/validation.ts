// Validates an email address against a standard format.
export const validateEmail = (email: string): string | null => {
  if (!email.trim()) {
    return 'Email is required.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return 'Please enter a valid email address.';
  }

  return null;
};

// Validates password strength (minimum 6 characters).
export const validatePassword = (password: string): string | null => {
  if (!password) {
    return 'Password is required.';
  }

  if (password.length < 6) {
    return 'Password must be at least 6 characters long.';
  }

  return null;
};

/**
 * Validates customer phone numbers (digits, spaces, dashes, optional + prefix).
 */
export const validatePhone = (phone: string): string | null => {
  if (!phone.trim()) {
    return 'Phone number is required.';
  }

  const phoneRegex = /^\+?[0-9\s\-]{7,15}$/;
  if (!phoneRegex.test(phone.trim())) {
    return 'Please enter a valid phone number.';
  }

  return null;
};

// Validates required text inputs (ex. full name or address).
export const validateRequired = (
  value: string,
  fieldName: string
): string | null => {
  if (!value || !value.trim()) {
    return `${fieldName} is required.`;
  }

  return null;
};
