/**
 * Big-score formatting.
 *
 * Below 1e6 the UI shows grouped integers (48,600); from 1e6 upwards it
 * switches to a neon scientific notation so the scoreboard never reflows.
 */
export type ScoreParts =
  | { kind: 'plain'; text: string }
  | { kind: 'sci'; mantissa: string; exponent: number }
  | { kind: 'special'; text: string };

const PLAIN_LIMIT = 1e6;

function grouped(value: number): string {
  const v = Math.floor(Math.abs(value));
  const s = String(v);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return value < 0 ? `-${out}` : out;
}

export function formatScoreParts(value: number): ScoreParts {
  if (Number.isNaN(value)) return { kind: 'special', text: '—' };
  if (!Number.isFinite(value)) return { kind: 'special', text: '∞' };
  const magnitude = Math.abs(value);
  if (magnitude < PLAIN_LIMIT) return { kind: 'plain', text: grouped(value) };
  const exponent = Math.floor(Math.log10(magnitude));
  const mantissaValue = value / Math.pow(10, exponent);
  const mantissa = mantissaValue.toFixed(2);
  return { kind: 'sci', mantissa, exponent };
}

/** Flat string form (clipboard, tests, aria-labels). */
export function formatScore(value: number): string {
  const parts = formatScoreParts(value);
  if (parts.kind === 'plain') return parts.text;
  if (parts.kind === 'sci') return `${parts.mantissa}e${parts.exponent}`;
  return parts.text;
}

export function formatMoney(value: number): string {
  return `$${grouped(value)}`;
}

/** MULT keeps at most two decimals but never shows trailing zeros. */
export function formatMult(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

/** Adds thousands separators to a plain integer (chips, targets). */
export function formatInt(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  return grouped(Math.round(value));
}

/** Compact emoji card score (48.6K / 1.2M). */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  const abs = Math.abs(value);
  if (abs < 10_000) return grouped(value);
  if (abs < 1e6) return `${(value / 1e3).toFixed(1)}K`;
  if (abs < 1e9) return `${(value / 1e6).toFixed(1)}M`;
  return `${(value / 1e9).toFixed(1)}B`;
}
