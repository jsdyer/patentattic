import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeIndex, searchIndex, timeline, worldwide } from '../web/family-model.mjs';

const queue = [['3000001','Water filter','Éco labo','B01D'],['3000002','Water pump','Demo','B02']];
const old = { published:'2020-03-01',checked:'2026-12-01', others:[[-1,'WO2019012345A1'], [3,'EP3010000A1']] };
const rows = makeIndex(queue, {'3000001':old, '3000003':{ ...old, title:'Archived', others:[] }});

test('Canadian queue, archived checks and unchecked numbers remain searchable', () => {
  assert.equal(rows.length, 3);
  assert.equal(searchIndex(rows,'CA 3,000,001 A1')[0].number,'3000001');
  assert.equal(searchIndex(rows,'3,000,002')[0].title,'Water pump');
  assert.equal(searchIndex(rows,'Archived')[0].number,'3000003');
  assert.equal(searchIndex(rows,'eco filter')[0].number,'3000001');
  assert.equal(searchIndex(rows,'EP 3010000 A1')[0].number,'3000001');
  assert.equal(searchIndex(rows,'water','WO').length,1);
  assert.equal(searchIndex(rows,'water','US').length,0);
});
test('offsets preserve civil dates across leap day and include Canada', () => {
  assert.deepEqual(timeline(rows[0]).map(r=>r.date),['2020-02-29','2020-03-01','2020-03-04']);
  assert.equal(timeline(rows[0])[1].id,'CA3000001A1');
  assert.deepEqual(timeline(rows.at(-1)),[]);
});
test('custom search stays inside Espacenet query', () => {
  const url = new URL(worldwide('kit & other/#stuff'));
  assert.equal(url.origin,'https://worldwide.espacenet.com');
  assert.equal(url.searchParams.get('q'),'kit & other/#stuff');
  assert.equal(new URL(worldwide('3,000,001')).searchParams.get('q'),'pn=CA3000001');
});
