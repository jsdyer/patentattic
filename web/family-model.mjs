// CIPO queue rows replace old metadata when the same application reappears.
const fold = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function documentKey(query) {
  const code = query.toUpperCase().replace(/[\s,.-]/g, '');
  if (/^\d{7}$/.test(code)) return 'CA' + code;
  return /^[A-Z]{2}\d{5,13}[A-Z]?\d?$/.test(code) ? code : '';
}

export function worldwide(query) {
  const url = new URL('https://worldwide.espacenet.com/patent/search');
  const number = documentKey(query);
  const term = number ? 'pn=' + number : query.trim();
  if (term) url.searchParams.set('q', term);
  return url.href;
}

export function makeIndex(queue, comparisons) {
  const rows = new Map(Object.entries(comparisons));
  for (const [number, title, applicant, ipc] of queue) {
    rows.set(number, { ...rows.get(number), title, applicant, ipc });
  }
  return Array.from(rows, ([number, row]) => {
    const references = (row.others || []).map(pair => pair[1]);
    const publication = 'CA' + number + 'A1';
    const text = fold([publication, row.title, row.applicant, row.ipc, ...references].join(' '));
    return { ...row, number, publication, text, references };
  }).sort((a,b) => b.references.length - a.references.length ||
    Number(!!b.checked) - Number(!!a.checked) || b.number.localeCompare(a.number));
}

export function searchIndex(rows, query, office = '') {
  const words = fold(documentKey(query) || query).split(' ').filter(Boolean);
  return rows.filter(row => (!office || row.references.some(id => id.startsWith(office)))
    && words.every(word => row.text.includes(word)));
}

export function timeline(row) {
  if (!row.published) return [];
  const base = Date.parse(row.published + 'T00:00:00Z');
  return [[0, row.publication], ...row.others].sort(([a], [b]) => a - b)
    .map(([gap, id]) => ({gap, id, date: new Date(base + gap * 86400000).toISOString().slice(0, 10)}));
}
