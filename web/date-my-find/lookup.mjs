import {parseStamp, original, findStamps} from './model.mjs';

const form = document.querySelector('#stamp');
const output = document.querySelector('#stamp-result');
const control = form.elements;
const params = new URLSearchParams(location.search);
if (['CA','US'].includes(params.get('country'))) control.country.value = params.get('country');
control.number.value = params.get('number') || '';
let index;
let sequence = 0;

function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function link(text, url) {
  const element = node('a',text);
  element.href = url;
  return element;
}
async function loadIndex() {
  if (!index) index = Promise.all(['./grants.json','../catalog.json','../pregrants.json'].map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Source unavailable');
    return response.json();
  })).catch(error => { index = undefined; throw error; });
  return index;
}
async function show() {
  const ticket = ++sequence;
  const stamp = parseStamp(control.number.value, control.country.value);
  output.replaceChildren();
  if (!stamp) {
    output.append(node('p','Enter one number from the selected issuing country. US lookup accepts utility grant numbers. Canadian document suffixes A, A1 and C are supported.'));
    return;
  }
  const register = link('Open the original '+(stamp.country === 'CA' ? 'Canadian register record' : 'US patent PDF'), original(stamp));
  if (stamp.country === 'US') {
    output.append(node('p','The US utility grant is outside the Canadian index. Use the document front page to read its dates.'),register);
    return;
  }
  output.append(node('p','Checking the Canadian index…'));
  try {
    const data = await loadIndex();
    if (ticket !== sequence) return;
    const results = findStamps(stamp,...data);
    output.replaceChildren(node('p',results.length ? 'Exact match for CA '+stamp.number+stamp.kind : 'No exact match in the local Canadian collections. Check the number in the original register.'));
    for (const item of results) {
      const card = node('article','');
      card.append(node('h3',item.title),node('p',item.id+' · '+item.type));
      for (const [label,value] of item.dates) card.append(node('p',label+' · '+value));
      if (item.link !== register.href) card.append(link('Read the worked patent record',item.link));
      output.append(card);
    }
    output.append(register);
  } catch {
    if (ticket === sequence) output.replaceChildren(node('p','The local index could not load. Open the official record or retry the search.'),register);
  }
}
form.addEventListener('submit',event => {
  event.preventDefault();
  const url = new URL(location.href);
  url.search = new URLSearchParams(new FormData(form)).toString();
  history.replaceState(null,'',url);
  show();
});
if (control.number.value) show();
