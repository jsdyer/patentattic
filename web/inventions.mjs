import {values,rank,high,points} from './history-model.mjs';
import {timeline} from './family-model.mjs';

const $=id=>document.getElementById(id);
function make(tag,text,cls){
  const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;
}
function anchor(text,url){const a=make('a',text);a.href=url;return a}
function control(text,action){const b=make('button',text);b.onclick=action;return b}
const num=x=>x==null?'No figure':x.toLocaleString('en-CA',{maximumFractionDigits:2});
let loading,restore;
export async function showHistory(params){
  const panel=$('inventions-view');
  try{
    if(!restore){
      panel.textContent='Opening the historical edition…';
      loading??=Promise.all(['inventions','technology','family-index'].map(async file=>{
        const r=await fetch('./'+file+'.json');
        if(!r.ok)throw Error('Missing '+file);
        return r.json();
      })).then(items=>mount(panel,...items));
      restore=await loading;
    }
    restore(params);
  }catch(e){
    console.error(e);loading=null;restore=null;
    panel.replaceChildren(make('p','Could not open the saved history.'),control('Try again',()=>showHistory(params)));
  }
}
function mount(panel,data,technology,index){
  panel.innerHTML=`
   <div class="kicker">Canada · Inventors by country of residence</div>
   <h2>Which technologies traded places?</h2>
   <p>Compare two fields for inventors based in Canada. Choose a patent office or group related filings into families. Explore individual inventions below the chart.</p>
   <div class="quick" id="it-presets"></div>
   <div class="it-controls">
    <label>What to count<select id="it-measure"></select></label>
    <label>Scale<select id="it-mode"><option value="count">Number attributed to Canada</option><option value="share">Share of Canadian total (%)</option></select></label>
    <label>Solid line<select id="it-left"></select></label>
    <label>Dashed line<select id="it-right"></select></label>
   </div>
   <div id="it-panel">
    <p id="it-scope"></p>
    <div class="it-pair" id="it-totals" aria-live="polite"></div>
    <div class="it-foot"><small id="it-top"></small><strong id="it-picked"></strong></div>
    <div id="it-chart"></div>
    <div class="it-foot"><span id="it-first"></span><span>Choose a year on the chart</span><span id="it-last"></span></div>
    <input aria-label="Selected year" id="it-year" type="range">
    <p id="it-story"></p>
    <div class="it-foot"><a id="it-url">Link to this comparison</a><button id="it-export">Save comparison CSV</button></div>
   </div>
   <div class="it-two">
    <div><h3 id="it-heading"></h3><p>Select a field to replace the solid line.</p><div id="it-rank"></div></div>
    <div><h3>One invention, several publications</h3>
      <p>A patent family connects documents filed for related inventions. Compare dates in these selected EPO records for Canadian applications. These examples are independent of the chart counts.</p>
      <label>Canadian publication<select id="it-family-select"></select></label><div id="it-family"></div>
    </div>
   </div>
   <div class="it-list"><h3>From electric light to eye tracking</h3>
     <p>Browse selected Canadian records in order. Follow a patent number to see the document or its historical source. The date is the publication or grant year.</p>
     <label>Filter the examples<input id="it-find" type="search" maxlength="80" placeholder="Try Bell, wireless or optical"></label>
     <div id="it-examples" class="it-timeline"></div>
     <p>Interested in how research gets funded? <a href="/researchledger/?view=connections&amp;grant=R21CA120232">Follow a UBC imaging award into US patents and papers</a>.</p>
   </div>
   <details id="it-method"><summary>Where the numbers come from and what a family means</summary>
    <p>Source · OECD Patent Statistics, Patents by WIPO technology domains and Patents in OECD selected technologies. Canada refers to inventor location. The OECD divides credit across countries for international teams, so values can be fractional. Locations do not establish nationality or ownership.</p>
    <p>Count grants by issue year and applications by filing year. A triadic family groups related filings at the European, Japanese and US offices. An IP5 family spans at least two offices and includes at least one of the five major offices. Both family series use the earliest priority year. Individual EPO examples show publication dates, which can differ.</p>
    <p>The share divides each field by the Canadian total for that series and year. A zero denominator or unavailable value leaves a gap. Field definitions can overlap, particularly across the WIPO and OECD groups. Totals across offices can include the same invention. Processing delays affect later years.</p>
    <p>Historical view adapted from <a href="https://data-explorer.oecd.org/vis?df%5Bag%5D=OECD.STI.PIE&amp;df%5Bid%5D=DSD_PATENTS%40DF_PATENTS_WIPO">OECD Data Explorer</a> · <a href="https://www.oecd.org/en/about/terms-conditions.html">OECD terms</a> · <a href="https://www.oecd.org/en/data/indicators/triadic-patent-families.html">Triadic families</a> · <a href="./inventions.json">Saved edition</a></p>
    <p id="it-source"></p>
    <p>Patent examples draw on the <a href="https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/introduction-intellectual-property-ip">Canadian Intellectual Property Office</a> and the existing Patent Attic catalogue. The chart and filters work locally. Opening a source takes you to its publisher.</p>
   </details>`;
  const src=$('it-source');src.append('OECD edition saved '+data.edition+' · ',anchor('WIPO fields CSV',data.sources[0]),' · ',anchor('OECD topics CSV',data.sources[1]));
  const a=$('it-left'),b=$('it-right'),measure=$('it-measure'),mode=$('it-mode'),slider=$('it-year'),pick=$('it-family-select'),search=$('it-find');
  const names=data.fields;
  for(const [k,d] of Object.entries(data.series))measure.add(new Option(d.name,k));
  for(const s of [a,b])for(const [key,title] of [['WIPO_','WIPO fields'],['o','OECD special topics']]){
    const group=make('optgroup');group.label=title;
    for(const [k,v] of Object.entries(names).filter(([k])=>k.startsWith(key)).sort((a,b)=>a[1].localeCompare(b[1])))group.append(new Option(v,k));
    s.append(group);
  }
  const pairs=[['Phones & computers','WIPO_03','WIPO_06'],['Optics & chips','WIPO_09','WIPO_08'],['AI & ICT','oAI','oICT'],['Machines & transport','WIPO_26','WIPO_32']];
  for(const [label,l,r] of pairs)$('it-presets').append(control(label,()=>{a.value=l;b.value=r;draw()}));
  const families=Object.entries(index.comparisons).filter(([,v])=>v.others?.length).sort((x,y)=>x[1].published.localeCompare(y[1].published));
  for(const [id,item] of families)pick.add(new Option('CA '+id+' · '+item.title,id));
  function family(){
    const id=pick.value,d=index.comparisons[id],box=$('it-family');
    if(!d){box.textContent='No linked publications for this edition.';return}
    const all=timeline({...d,publication:'CA'+id+'A1'}),span=all.at(-1).gap-all[0].gap;
    box.replaceChildren(make('p',d.title),anchor('Explore this family ↗','?view=families&ca='+id));
    box.firstElementChild.nextElementSibling.dataset.family=id;
    box.append(make('p',all.length+' shown publications · '+num(span)+' days from first to last'));
    const list=make('ol');
    for(const item of all){const li=make('li');li.append(item.date+' · ',anchor(item.id,'https://worldwide.espacenet.com/patent/search?q=pn%3D'+item.id));list.append(li)}
    box.append(list);
  }
  const intro='https://ised-isde.canada.ca/site/canadian-intellectual-property-office/en/introduction-intellectual-property-ip';
  const early=[
    [1874,'3738','Woodward and Evans · Electric light','./date-my-find/woodward-evans-light/'],
    [1877,'7789','Alexander Graham Bell · Electric telephony',intro],
    [1881,'13809','Bell · Further telephone improvements',intro],
    [1887,'26701','Bell · Playing sound from a phonograph record',intro],
    [1909,'116463','Robertson · Square-recess screw','./date-my-find/robertson-screw/'],
    [1937,'367104','J. Armand Bombardier · Snowmobile',intro]
  ];
  const items=early.map(([year,id,title,url])=>[year,'CA '+id,title,url,'Grant']).concat(technology.records.map(r=>[r.date.slice(0,4),r.id,r.title,'https://patents.google.com/patent/'+r.id+'/en',r.id.endsWith('A1')?'Published application':'Grant'])).sort((x,y)=>x[0]-y[0]);
  function illustrations(){
    const target=$('it-examples'),term=search.value.trim().toLowerCase();target.replaceChildren();
    for(const [year,id,title,url,kind] of items){
      if(![year,id,title].join(' ').toLowerCase().includes(term))continue;
      const c=make('article');c.append(make('small',year+' · '+kind),anchor(title,url),id);target.append(c);
    }
    if(!target.childElementCount)target.textContent='No selected example matches. Try a shorter term or search Canadian patents.';
  }
  let rows,roof;
  function state(){
    const q=new URLSearchParams({view:'inventions',series:measure.value,left:a.value,right:b.value,scale:mode.value,year:slider.value});
    if(pick.value)q.set('example',pick.value);
    if(search.value)q.set('find',search.value);
    $('it-url').href=$('inventions-tab').href='?'+q;
    if(!panel.hidden)history.replaceState(null,'','?'+q);
  }
  const show=v=>v==null?'Unavailable':num(v)+(mode.value==='share'?'%':'');
  function choose(){
    const i=rows.findIndex(x=>x.year===Number(slider.value)),row=rows[i];
    $('it-picked').textContent=String(row.year);
    $('it-totals').replaceChildren(...[[a,row.left],[b,row.right]].map(([s,v])=>make('span',names[s.value]+' · '+show(v))));
    const x=900*i/(rows.length-1);
    const cursor=$('it-cursor');cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);
    $('it-heading').textContent='Leading WIPO fields in '+row.year;
    const ranked=rank(data.series[measure.value],row.year,names),list=$('it-rank');list.replaceChildren();
    for(const f of ranked.slice(0,5)){
      const value=mode.value==='share'?(row.total?f.n/row.total*100:null):f.n;
      const btn=control(f.name+' · '+show(value),()=>{a.value=f.key;draw();a.focus()});
      btn.style.setProperty('--frac',100*f.n/(ranked[0].n||1)+'%');list.append(btn);
    }
    if(!row.total)list.replaceChildren(make('p','The reported total is zero.'));
    state();
  }
  function draw(year=+slider.value){
    const series=data.series[measure.value],kind=measure.value.split('.')[1];
    rows=values(series,a.value,b.value,mode.value==='share');
    slider.min=rows[0].year;slider.max=rows.at(-1).year;slider.value=year;
    $('it-first').textContent=slider.min;$('it-last').textContent=slider.max;
    const date={GR:'grant year',AP:'application year',PF:'earliest priority year'}[kind];
    $('it-scope').textContent=series.name+' · '+slider.min+'–'+slider.max+' by '+date+'. Fractional credit is shared among inventor countries.';
    const max=Math.max(...rows.flatMap(r=>[r.left||0,r.right||0]));
    roof=Math.max(.01,Math.ceil(max/Math.pow(10,Math.floor(Math.log10(max||1))))*Math.pow(10,Math.floor(Math.log10(max||1))));
    $('it-top').textContent='Scale from 0 to '+show(roof);
    const chart=$('it-chart');
    chart.innerHTML='<svg viewBox="0 0 900 205" preserveAspectRatio="none" role="img" aria-label="Two technology series. Use the year slider for exact figures."><path d="M0 1H900M0 51H900M0 101H900M0 151H900M0 201H900" stroke="#c4cab6" stroke-width="1"/><g fill="none" stroke-width="3" transform="translate(0 1)"><path id="it-a" stroke="#325f3a" vector-effect="non-scaling-stroke"/><path id="it-b" stroke="#9a4128" stroke-dasharray="7 4" vector-effect="non-scaling-stroke"/></g><line id="it-cursor" stroke="#182621" stroke-width="2" y1="0" y2="202"/></svg>';
    $('it-a').setAttribute('d',points(rows,'left',900,200,roof));$('it-b').setAttribute('d',points(rows,'right',900,200,roof));
    chart.onclick=e=>{const box=chart.getBoundingClientRect();slider.value=rows[0].year+Math.round((e.clientX-box.left)/box.width*(rows.length-1));choose()};
    $('it-story').textContent=[[a,'left'],[b,'right']].map(([s,k])=>{
      const peak=high(rows,k);
      return names[s.value]+(peak?' reached its highest reported value here in '+peak.year+' ('+show(peak[k])+').':' has no reported observations.');
    }).join(' ');
    choose();
  }
  for(const s of [a,b,measure,mode])s.onchange=()=>draw();
  slider.oninput=choose;pick.onchange=()=>{family();state()};search.oninput=()=>{illustrations();state()};
  $('it-export').onclick=()=>{
    const csv=[['Series','Year',names[a.value],names[b.value],'Scale','Total attributed to Canada'],...rows.map(r=>[data.series[measure.value].name,r.year,r.left,r.right,mode.value==='share'?'percent':'count',r.total])].map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
    const u=URL.createObjectURL(new Blob([csv],{type:'text/csv'})),tag=anchor('Save',u);tag.download='canadian-inventors.csv';tag.click();setTimeout(()=>URL.revokeObjectURL(u),1500);
  };
  return q=>{
    for(const [s,k,f] of [[measure,'series','US50.GR'],[a,'left','WIPO_03'],[b,'right','WIPO_06'],[mode,'scale','count'],[pick,'example','3016489']]){
      s.value=q.get(k)||f;if(!s.value)s.value=f;if(!s.value)s.selectedIndex=0;
    }
    search.value=(q.get('find')||'').slice(0,80);
    family();illustrations();draw(Number(q.get('year'))||2000);
  };
}
