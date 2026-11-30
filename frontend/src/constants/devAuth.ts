export const DEV_LOGIN_PRESETS = [
  { id: 'admin', label: 'Admin', email: 'admin@example.com', password: '12345678' },
  { id: 'customer', label: 'Customer', email: 'test@user.com', password: '123456' },
];

export function isDevAuthHelpersEnabled() {
  return process.env.NODE_ENV === 'development';
}
