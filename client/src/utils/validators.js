const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values) {
  const errors = {};

  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  }

  return errors;
}

export function validateRegister(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (values.name.trim().length > 50) {
    errors.name = 'Name cannot exceed 50 characters';
  }

  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (values.password.length > 72) {
    errors.password = 'Password cannot exceed 72 characters';
  } else if (!/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) {
    errors.password = 'Password must include at least one letter and one number';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export function validateTicket(values) {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required';
  } else if (values.title.trim().length < 5) {
    errors.title = 'Title must be at least 5 characters';
  } else if (values.title.trim().length > 100) {
    errors.title = 'Title cannot exceed 100 characters';
  }

  if (!values.description.trim()) {
    errors.description = 'Description is required';
  } else if (values.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters';
  } else if (values.description.trim().length > 1000) {
    errors.description = 'Description cannot exceed 1000 characters';
  }

  if (!values.category) {
    errors.category = 'Category is required';
  }

  if (!values.priority) {
    errors.priority = 'Priority is required';
  }

  if (!values.hostelBlock.trim()) {
    errors.hostelBlock = 'Hostel block is required';
  } else if (values.hostelBlock.trim().length < 2) {
    errors.hostelBlock = 'Hostel block must be at least 2 characters';
  } else if (values.hostelBlock.trim().length > 30) {
    errors.hostelBlock = 'Hostel block cannot exceed 30 characters';
  }

  if (!values.roomNumber.trim()) {
    errors.roomNumber = 'Room number is required';
  } else if (values.roomNumber.trim().length > 10) {
    errors.roomNumber = 'Room number cannot exceed 10 characters';
  }

  return errors;
}

export function validateComment(message) {
  const trimmed = message.trim();
  if (!trimmed) return 'Message is required';
  if (trimmed.length > 500) return 'Message cannot exceed 500 characters';
  return '';
}
