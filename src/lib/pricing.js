import { CATEGORIES } from '@/config/registration';

/** Fallback pricing for when public event settings are unavailable. */
export const PRICING = {
  baseFamilyPassPaise: 9900, // Rs 99 flat family squad pass
  includedFamilyMembers: 5, // members covered by the flat pass
  extraMemberPaise: 9900, // each member beyond the included count
  processingFeePaise: 0,
};

export function formatPaiseAsRupees(paise) {
  return (paise / 100).toFixed(2);
}

export function parseRupeesToPaise(value) {
  const amount = String(value).trim();
  if (!/^\d+(?:\.\d{0,2})?$/.test(amount)) return null;
  const [rupees, fraction = ''] = amount.split('.');
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}

export function buildFees({ category, familyCount = 0 }, pricing = PRICING) {
  const cat = CATEGORIES.find((c) => c.id === category);
  const extra = Math.max(0, familyCount - pricing.includedFamilyMembers);
  const included = Math.min(familyCount, pricing.includedFamilyMembers);
  const lines = [{ key: 'primary', label: `${cat ? cat.label : 'Runner'} - Family Squad Pass`, amountPaise: pricing.baseFamilyPassPaise }];
  if (familyCount > 0) lines.push({ key: 'family', label: `Family members (${included})`, amountPaise: 0, note: 'Included' });
  if (extra > 0) lines.push({ key: 'extra', label: `Additional members (${extra})`, amountPaise: extra * pricing.extraMemberPaise });
  lines.push({ key: 'processing', label: 'Processing fee', amountPaise: pricing.processingFeePaise, note: pricing.processingFeePaise ? '' : 'Free' });
  const totalPaise = lines.reduce((s, l) => s + l.amountPaise, 0);
  return { lines, totalPaise };
}
