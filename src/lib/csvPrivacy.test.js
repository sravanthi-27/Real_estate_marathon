import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from './csv';
import { maskEmail, maskMobile } from './privacy';

describe('export privacy and CSV safety', () => {
  it('masks runner contact details for volunteer check-in views', () => {
    expect(maskMobile('9876543210')).toBe('******10');
    expect(maskEmail('runner@example.com')).toBe('r***@example.com');
  });

  it.each(['=1+1', '+cmd', '-2+3', '@SUM(A1:A2)', '  =HYPERLINK("x")', '\t=1+1'])(
    'escapes formula-triggering CSV cells beginning with %s',
    (value) => {
      expect(escapeCsvCell(value)).toContain(`'${value.replaceAll('"', '""')}`);
    },
  );

  it('quotes CSV delimiters and embedded quotes', () => {
    expect(escapeCsvCell('Runner, "A"')).toBe('"Runner, ""A"""');
  });
});
