// All money is stored as JS numbers rounded to 2 decimals (rupees). For a small-business
// ledger this is adequate; every write path rounds through round2() to avoid float drift.
export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const formatINR = (n) => {
  const v = Number(n) || 0;
  const hasFraction = Math.abs(v % 1) > 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(v);
};
// PDF-safe variant (the built-in Helvetica font has no glyph for the rupee sign).
export const formatINRPlain = (n) =>
  `Rs. ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(n) || 0)}`;
