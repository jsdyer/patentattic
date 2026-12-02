import assert from 'node:assert/strict';
import test from 'node:test';
import {parseStamp,original,findStamps} from '../web/date-my-find/model.mjs';

test('bounded exact numbers preserve jurisdiction and document suffix',()=>{
  assert.deepEqual(parseStamp(' ca 116,463 ','CA'),{country:'CA',number:'116463',kind:''});
  for(const bad of ['US 116463','ca 12,34','CA 116463 and 3738','000','00000000A1','116463B2']) assert.equal(parseStamp(bad,'CA'),null);
  assert.equal(original(parseStamp('US 975,285','US')).split('/').at(-1),'0975285');
  assert.equal(parseStamp('20240000000','US'),null);
});
test('a kind selects only its document and bare numbers may have multiple records',()=>{
  const old=[{number:'116463',title:'Screw',grant:'1909-02-02',slug:'robertson-screw'}];
  const catalog={records:[{highlight:'CA3000000A1',title:'Publication',date:'2020-01-01',fields:{'Document kind':'Published application'}}]};
  const queue={updated:'2021-01-01',rows:[['3000000','Application','','','2020-12-20']]};
  const get = n=>findStamps(parseStamp(n,'CA'),old,catalog,queue);
  assert.equal(get('3000000').length,2);
  assert.equal(get('3000000A1')[0].dates[0][0],'Application publication date');
  assert.equal(get('3000000C').length,0);
  assert.deepEqual(get('116463A')[0].dates,[['Grant date','1909-02-02']]);
  assert.equal(get('116463C').length,0);
  assert.equal(get('3000000')[1].dates[0][0],'Final fee received');
  assert.equal(findStamps(parseStamp('116463','US'),old,catalog,queue).length,0);
});
