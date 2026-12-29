// Pure JS Auth Form Validation Helpers (Phase 8C.3)
// Mirrors backend `backend/app/schemas/auth.py` rules exactly.
// Never logs or persists passwords.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function utf8ByteLength(str) {
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length;
  }
}

export function getPasswordStrengthChecks(password = '') {
  const value = String(password);
  return [
    { id: 'length', label: 'At least 8 characters', met: value.length >= 8 },
    { id: 'upper', label: 'One uppercase letter (A–Z)', met: /[A-Z]/.test(value) },
    { id: 'lower', label: 'One lowercase letter (a–z)', met: /[a-z]/.test(value) },
    { id: 'digit', label: 'One number (0–9)', met: /\d/.test(value) },
    { id: 'special', label: 'One special character', met: /[^A-Za-z0-9]/.test(value) },
  ];
}

export function validateLoginForm({ email = '', password = '' } = {}) {
  const errors = {};
  const cleanEmail = String(email).trim();

  if (!cleanEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_RE.test(cleanEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (utf8ByteLength(password) > 72) {
    errors.password = 'Password must not exceed 72 UTF-8 bytes.';
  }

  return errors;
}

export function validateRegisterForm({
  name = '',
  email = '',
  password = '',
  confirmPassword = '',
} = {}) {
  const errors = {};
  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim();

  if (!cleanName) {
    errors.name = 'Full name is required.';
  } else if (cleanName.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (cleanName.length > 120) {
    errors.name = 'Name must be 120 characters or fewer.';
  }

  if (!cleanEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_RE.test(cleanEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (utf8ByteLength(password) > 72) {
    errors.password = 'Password must not exceed 72 UTF-8 bytes.';
  } else {
    const failedChecks = getPasswordStrengthChecks(password).filter((c) => !c.met);
    if (failedChecks.length > 0) {
      errors.password = `Missing: ${failedChecks.map((c) => c.label.toLowerCase()).join(', ')}.`;
    }
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function getUserInitials(name = '', email = '') {
  const cleanName = String(name || '').trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  const cleanEmail = String(email || '').trim();
  if (cleanEmail) return cleanEmail.slice(0, 2).toUpperCase();
  return 'FS';
}
