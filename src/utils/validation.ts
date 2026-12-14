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


