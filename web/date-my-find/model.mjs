export function parseStamp(input, country) {
  if (!['CA','US'].includes(country)) return null;
  const value = String(input).trim().toUpperCase();
  const match = /^(?:(CA|US)\s*)?(\d{1,3}(?:,\d{3})+|\d+)\s*(A1|B1|B2|C|A)?$/.exec(value);
  if (!match || (match[1] && match[1] !== country)) return null;
  const number = match[2].replaceAll(',','').replace(/^0+/,'');
  const kind = match[3] || '';
  if (!number || number.length > (country === 'CA' ? 7 : 8)) return null;
  if (kind && !(country === 'CA' ? ['A','A1','C'] : ['A','B1','B2']).includes(kind)) return null;
  return {country,number,kind};
}

export function original({country,number}) {
  return country === 'CA'
    ? 'https://cipo-opic.ic.gc.ca/opic-cipo/cpd/eng/patent/' + number + '/summary.html'
    : 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/' + number.padStart(7,'0');
}

export function findStamps(stamp, historic, catalog, edition) {
  if (stamp.country !== 'CA') return [];
  const {number,kind} = stamp;
  const results = [];
  const old = historic.find(p => p.number === number);
  if (old && (!kind || kind === 'A')) {
    const dates = [['Grant date',old.grant]];
    if (old.filing) dates.unshift(['Application filing year',old.filing]);
    results.push({title:old.title,type:'Historical Canadian grant',id:'CA '+number,dates,link:old.slug+'/'});
  }
  for (const item of catalog.records) {
    const [,digits,suffix] = /^CA(\d+)(A1|C)$/.exec(item.highlight) || [];
    if (digits !== number || (kind && suffix !== kind)) continue;
    results.push({title:item.title,type:item.fields['Document kind'],id:item.highlight,
      dates:[[suffix === 'C' ? 'Grant publication date' : 'Application publication date',item.date]],link:original(stamp)});
  }
  if (!kind) {
    const pre = edition.rows.find(row => row[0] === number);
    if (pre) results.push({title:pre[1] || 'Title unavailable', type:'Pending application listed in the '+edition.updated+' workbook',
      id:'CA '+number, dates:[['Final fee received',pre[4] || 'Not supplied']],link:original(stamp)});
  }
  return results;
}
