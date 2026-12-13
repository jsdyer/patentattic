import {showHistory} from './inventions.mjs';
import { loadQueue } from './pregrants.mjs';
import { makeIndex, searchIndex, timeline, worldwide } from './family-model.mjs';

const byId = id => document.getElementById(id);
const field = byId('family-query');
const office = byId('family-office');
const pager = byId('family-pages');
const size = 8;
let page = 1;
let loading;
let rows;
const regions = new Intl.DisplayNames(['en'], {type: 'region'});
const offices = {WO:'WIPO international publication', EP:'European Patent Office', EA:'Eurasian Patent Office',
  AP:'African Regional Intellectual Property Organization', OA:'African Intellectual Property Organization'};
const officeName = code => offices[code] || regions.of(code);
const count = n => n.toLocaleString('en-CA');

function el(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function external(label, href) {
  return Object.assign(el('a', label + ' ↗'), {href, target:'_blank', rel:'noopener noreferrer'});
}

function comparison(record, expanded) {
  const card = el('article', null, 'record');
  card.append(el('p', ['CA ' + record.number, record.ipc].filter(Boolean).join('  ·  '), 'kicker'),
    el('h3', record.title || 'Title unavailable'), el('p', record.applicant || 'Applicant unavailable', 'para'));
  if (record.published) {
    const details = el('details');
    const other = record.others.length;
    details.append(el('summary', other
      ? 'Compare Canada with ' + other + (other === 1 ? ' other office' : ' other offices')
      : 'Canadian publication only in this comparison'));
    const list = el('ol', null, 'pub-dates');
    for (const {gap, date, id} of timeline(record)) {
      const code = id.slice(0, 2);
      const item = el('li');
      if (code === 'CA') item.className = 'baseline';
      if (code === office.value) item.className = 'match';
      const days = Math.abs(gap);
      const label = days + (days === 1 ? ' day' : ' days') + (gap < 0 ? ' earlier' : ' later');
      item.append(el('time', date), el('span', officeName(code)),
        external(id, worldwide(id)), el('strong', code === 'CA' ? 'Canadian date' : gap === 0 ? 'Same day' : label));
      list.append(item);
    }
    details.append(list, el('p', 'Checked ' + record.checked + '  ·  CIPO edition ' + record.edition, 'kicker'));
    details.open = expanded;
    card.append(details);
  } else {
    card.append(el('p', 'No saved comparison yet. Check the patent family in Espacenet.', 'para'));
  }
  const actions = el('div', null, 'actions');
  const permalink = el('a', 'Link to this application');
  permalink.href = '?view=families&ca=' + record.number;
  actions.append(external('Espacenet', worldwide('CA' + record.number)),
    external('Canadian record', 'https://brevets-patents.ic.gc.ca/opic-cipo/cpd/eng/patent/' + record.number + '/summary.html'),
    permalink);
  card.append(actions);
  return card;
}

function chart(matches) {
  const totals = new Map();
  for (const row of matches) {
    if (!row.references.length) continue;
    for (const code of new Set(row.references.map(id => id.slice(0,2)))) {
      totals.set(code, (totals.get(code) || 0) + 1);
    }
  }
  byId('office-summary').hidden = totals.size === 0;
  byId('office-title').textContent = 'Compare publication counts across ' + totals.size +
    (totals.size === 1 ? ' office' : ' offices');
  const max = Math.max(1, ...totals.values());
  byId('office-bars').replaceChildren(...[...totals].sort((a,b) => b[1] - a[1]).map(([code, total]) => {
    const button = el('button');
    const bar = el('span');
    bar.style.width = 100 * total / max + '%';
    button.append(el('span', officeName(code)), bar, el('strong', count(total)));
    button.setAttribute('aria-pressed', String(office.value === code));
    button.addEventListener('click', () => {
      office.value = office.value === code ? '' : code;
      byId('office-summary').open = false;
      update();
      office.focus();
    });
    return button;
  }));
}

function render() {
  byId('worldwide').href = worldwide(field.value);
  if (!rows) return;
  const all = searchIndex(rows, field.value);
  chart(all);
  const matches = office.value ? searchIndex(all, '', office.value) : all;
  const verified = matches.filter(item => item.checked).length;
  const first = (page - 1) * size;
  const resultCount = count(matches.length) + (matches.length === 1 ? ' application' : ' applications');
  let status = resultCount + ' with saved publication dates';
  if (!matches.length) {
    status = office.value ? 'No saved match for this office. Try all offices or search worldwide.'
      : 'No local matches. Try fewer words or search worldwide on Espacenet.';
  } else if (!verified) {
    status = resultCount + '  ·  No saved comparisons yet. Check any result on Espacenet.';
  } else if (verified < matches.length) {
    status = resultCount + '  ·  ' + count(verified) + ' with saved publication dates, shown first';
  }
  byId('family-status').textContent = status;
  byId('families').replaceChildren(...matches.slice(first, first + size)
    .map((record, i) => comparison(record, i === 0 || !!office.value)));
  pager.hidden = matches.length <= size;
  byId('family-page').textContent = page + ' / ' + count(Math.ceil(matches.length / size));
  byId('family-previous').disabled = first === 0;
  byId('family-next').disabled = first + size >= matches.length;
}

async function load() {
  const [edition, index] = await Promise.all([
    loadQueue().catch(() => null),
    fetch(new URL('family-index.json', import.meta.url)).then(r => r.ok ? r.json() : null).catch(() => null)
  ]);
  const comparisons = index?.comparisons || {};
  const checked = Object.keys(comparisons).length;
  rows = makeIndex(edition?.rows || [], comparisons);
  const codes = new Set(rows.flatMap(row => row.references.map(id => id.slice(0, 2))));
  for (const code of [...codes].sort((a,b) => officeName(a).localeCompare(officeName(b)))) {
    office.add(new Option(officeName(code) + ' (' + code + ')', code));
  }
  office.disabled = !codes.size;
  byId('family-scope').textContent = (edition
    ? count(edition.rows.length) + ' applications in the ' + edition.updated + ' Canadian edition. '
    : 'Canadian queue unavailable. ') + (checked
    ? count(checked) + ' applications checked, most recently on ' + index.checked + '. The office filter covers saved comparisons only.'
    : 'Saved publication dates are unavailable. Search worldwide with Espacenet.');
  render();
}

function update() {
  const url = new URL(location.href);
  if (url.searchParams.has('ca') && field.value !== url.searchParams.get('ca')) {
    url.searchParams.delete('ca');
    history.replaceState(null, '', url);
  }
  page = 1;
  render();
}
field.addEventListener('input', update);
office.addEventListener('change', update);
byId('family-filters').addEventListener('submit', event => { event.preventDefault(); update(); });
byId('family-filters').addEventListener('reset', event => {
  event.preventDefault();
  field.value = '';
  office.value = '';
  update();
  field.focus();
});
for (const [id,step] of [['family-next',1],['family-previous',-1]]) {
  byId(id).addEventListener('click', () => {
    page += step;
    render();
    byId('family-status').scrollIntoView();
  });
}

function view() {
  const query = new URLSearchParams(location.search);
  const family = query.get('view') === 'families';
  const inventions=query.get('view')==='inventions';
  const active=inventions?'inventions':family?'family':'canada';
  for (const name of ['inventions','family','canada']){
    byId(name+'-view').hidden=name!==active;
    const tab=byId(name+'-tab');
    if(name===active)tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  if(inventions)showHistory(query);
  if (family) {
    loading ??= load();
    const number = query.get('ca');
    if (/^\d{7}$/.test(number)) {
      field.value = number;
      office.value = '';
      update();
    }
  }
}

byId('main').addEventListener('click', event => {
  const link = event.target.closest('#inventions-tab, #family-tab, #canada-tab, [data-family]');
  if (!link || event.button || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
  event.preventDefault();
  if (link.href !== location.href) history.pushState(null, '', link.href);
  view();
  if (link.dataset.family) {
    byId('family-heading').focus({preventScroll:true});
    byId('family-tab').scrollIntoView({block:'start'});
  }
});
window.addEventListener('popstate', view);
view();
