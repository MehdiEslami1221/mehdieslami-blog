import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepare} from '../scripts/import-editorial.mjs';

function bundle() {
  const page = {slug:'test',title:'Title',tags:['Coding'],excerpt:'Summary',sourceLabel:'Source',
    seoTitle:'Title',seoDescription:'Summary',alt:'Cover',caption:'Caption',
    sections:[{heading:'Heading',paragraphs:['Paragraph']}]};
  return {source:'https://example.org/',categoryId:'coding',fa:structuredClone(page),en:page};
}
const figure = {file:'figure-1.png',alt:'Keyboard',caption:'Caption'};
test('covers alone still work and figures follow localized paragraphs',()=>{
  const b=bundle();
  assert.equal(prepare(b,'cover','now').documents[0].body.length,3);
  b.fa.sections[0].figure={...figure,alt:'صفحه‌کلید'};
  assert.throws(()=>prepare(b),/Mismatched/);
  b.en.sections[0].figure=figure;
  const [fa,en]=prepare(b,'cover','now').documents;
  assert.equal(fa.body[2].alt,'صفحه‌کلید');
  assert.equal(en.body[2].asset._ref,figure.file);
  assert.equal(en.body[3].markDefs[0].href,b.source);
});
test('reject paths outside the bundle and non-HTTPS references',()=>{
  const b=bundle();
  b.en.sections[0].figure={...figure,file:'../cover.png'};
  assert.throws(()=>prepare(b),/filename/);
  b.fa.references=[{label:'Source',url:'http://example.org/'}];
  assert.throws(()=>prepare(b),/editorial link/);
});
