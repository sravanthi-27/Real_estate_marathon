export function maskMobile(value) {
  if (!value) return '';
  return `******${String(value).slice(-2)}`;
}

export function maskEmail(value) {
  if (!value) return '';
  const [local, domain] = String(value).split('@');
  if (!domain) return '***';
  return `${local?.charAt(0) || '*'}***@${domain}`;
}
