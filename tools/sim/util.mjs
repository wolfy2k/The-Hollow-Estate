/* Small helpers of the simulator: seeds, number formats, the one-line-per-row table printer, flag parsing. */

/** A 32-bit seed from any parts (FNV-1a over their text): the same parts always give the same seed. */
export function hashSeed(...parts) {
  let h = 0x811c9dc5;
  for (const ch of parts.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h || 1;
}
export const fx = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '-');
export const pct = v => (Number.isFinite(v) ? Math.round(v * 100) + '%' : '-');

/** Print rows as aligned columns (one line per row). */
export function table(cols, rows) {
  const w = cols.map((c, i) => Math.max(c.length, ...rows.map(r => String(r[i]).length)));
  const line = r => r.map((v, i) => String(v).padEnd(w[i])).join('  ').trimEnd();
  return [line(cols), ...rows.map(line)].join('\n');
}

/** --key=value flags (and bare --flag = true); positional words go to `_`. */
export function parseFlags(argv) {
  const o = { _: [] };
  for (const a of argv) {
    const m = /^--([\w-]+)(?:=(.*))?$/.exec(a);
    if (m) o[m[1]] = m[2] === undefined ? true : m[2]; else o._.push(a);
  }
  return o;
}
export const list = (v, d) => (v === undefined || v === true ? d : String(v).split(',').filter(Boolean));
