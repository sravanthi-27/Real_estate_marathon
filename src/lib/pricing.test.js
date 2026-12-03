import { describe, expect, it } from 'vitest';
import { buildFees, formatPaiseAsRupees, parseRupeesToPaise } from './pricing';

describe('buildFees', () => {
  it('uses the flat pass for five members', () => {
    const result = buildFees({ category: '5k', familyCount: 5 });
    expect(result.totalPaise).toBe(9900);
  });

  it('adds one extra member pass beyond five', () => {
    const result = buildFees({ category: '5k', familyCount: 6 });
    expect(result.totalPaise).toBe(19800);
  });

  it('uses database pricing overrides', () => {
    const result = buildFees(
      { category: '10k', familyCount: 6 },
      { baseFamilyPassPaise: 12000, includedFamilyMembers: 5, extraMemberPaise: 2000, processingFeePaise: 100 },
    );
    expect(result.totalPaise).toBe(14100);
  });
});

describe('admin pricing currency conversion', () => {
  it('formats stored paise as rupees with two decimal places', () => {
    expect(formatPaiseAsRupees(9900)).toBe('99.00');
    expect(formatPaiseAsRupees(5)).toBe('0.05');
  });

  it('converts rupee amounts to integer paise without floating point rounding', () => {
    expect(parseRupeesToPaise('99')).toBe(9900);
    expect(parseRupeesToPaise('99.5')).toBe(9950);
    expect(parseRupeesToPaise('99.99')).toBe(9999);
  });

  it('rejects invalid or unsafe rupee amounts', () => {
    expect(parseRupeesToPaise('')).toBeNull();
    expect(parseRupeesToPaise('-1')).toBeNull();
    expect(parseRupeesToPaise('1.234')).toBeNull();
    expect(parseRupeesToPaise('90071992547409.92')).toBeNull();
  });
});
