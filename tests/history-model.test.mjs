import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {values,high,rank,points} from '../web/history-model.mjs';
const data=JSON.parse(readFileSync(new URL('../web/inventions.json',import.meta.url)));
test('Seven distinct office or family series and comparable field definitions',()=>{
  assert.equal(Object.keys(data.series).length,7);
  for(const s of Object.values(data.series)){
    const rows=values(s,'WIPO_06','WIPO_03',false);
    assert.ok(rows.length>=23);
    assert.equal(rows.at(-1).year-rows[0].year+1,rows.length);
    assert.ok(high(rows,'left').left>0);
    for(const row of rows){
      const ordered=rank(s,row.year,data.fields);
      assert.equal(ordered.length,35);
      assert.ok(ordered.every(({n,name})=>n>=0&&name));
    }
  }
});
test('No false zero when the denominator is missing or a field is absent',()=>{
  const rows=values({years:{2000:{a:0,b:1,_T:10},2001:{a:0,b:0,_T:0},2002:{a:1,_T:4}}},'a','b',true);
  assert.deepEqual(rows.map(r=>r.left),[0,null,25]);
  assert.deepEqual(rows.map(r=>r.right),[10,null,null]);
  assert.equal(points(rows,'left',900,200,25).split('M').length,3);
});
test('Family dates use an independent range',()=>{
  const rows=values(data.series['9P50_2.PF'],'WIPO_09','WIPO_08',true);
  assert.equal(rows[0].year,1985);
  assert.ok(rows[1].left>3&&rows[1].left<3.3);
});
