export default function Toast({ message, tone = 'info' }) {
  if (!message) return null;
  return <div role="status" aria-live="polite" data-tone={tone}>{message}</div>;
}
