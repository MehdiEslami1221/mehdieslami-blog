import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const api = 'https://kaaepoyb.api.sanity.io/v2026-01-01';
const langs = ['fa', 'en'];
const ref = id => ({_type: 'reference', _ref: id});
function line(value, limit) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw Error('Missing or oversized editorial field');
  return value.trim();
}
export function prepare(bundle, image, publishedAt) {
  const source = new URL(bundle.source);
  if (source.protocol !== 'https:' || source.username || source.password || source.hash) throw Error('Invalid primary source');
  const key = createHash('sha256').update(source.href).digest('hex').slice(0,32);
  const category = line(bundle.categoryId,128);
  const documents = langs.map(lang => {
    const p = bundle[lang];
    const slug = line(p.slug,120);
    if (!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)) throw Error('Invalid slug');
    if (!Array.isArray(p.tags) || !p.tags.length || p.tags.length > 8 || new Set(p.tags).size !== p.tags.length) throw Error('Invalid tags');
    if (!Array.isArray(p.sections) || !p.sections.length) throw Error('Missing article sections');
    const block = (style,text,index,link) => ({
      _type:'block', _key:'b'+index, style,
      children:[{_type:'span', _key:'s', text, marks:link?['source']:[]}],
      markDefs:link?[{_type:'link',_key:'source',href:link}]:[]
    });
    const body = [];
    for (const section of p.sections) {
      body.push(block('h2',line(section.heading,160),body.length));
      if (!Array.isArray(section.paragraphs) || !section.paragraphs.length) throw Error('Empty section');
      for (const text of section.paragraphs) body.push(block('normal',line(text,4000),body.length));
      if (section.figure) {
        const {file,alt,caption} = section.figure;
        if (typeof file !== 'string' || !/^figure-[1-9][0-9]?\.png$/.test(file)) throw Error('Invalid figure filename');
        body.push({_type:'image', _key:'fig'+body.length, asset:ref(file),
          alt:line(alt,250), caption:line(caption,250)});
      }
    }
    for (const item of p.references ?? []) {
      const url = new URL(item.url);
      if (url.protocol !== 'https:' || url.username || url.password) throw Error('Invalid editorial link');
      body.push(block('normal',line(item.label,200),body.length,url.href));
    }
    body.push(block('normal',line(p.sourceLabel,200),body.length,source.href));
    return {_type:'post', _id:'editorial-'+key+'-'+lang, language:lang,
      translation:ref('editorial-'+key+'-'+(lang==='fa'?'en':'fa')), category:ref(category),
      title:line(p.title,180), slug:{_type:'slug',current:slug}, excerpt:line(p.excerpt,320),
      tags:p.tags.map(t=>line(t,80)), body, publishedAt, seoTitle:line(p.seoTitle,70),
      seoDescription:line(p.seoDescription,170), cover:{_type:'image',asset:ref(image),
        alt:line(p.alt,250),caption:line(p.caption,250)}};
  });
  const figures = documents.map(doc=>doc.body.filter(b=>b._type==='image').map(b=>b.asset._ref));
  if (figures[0].join() !== figures[1].join()) throw Error('Mismatched figures');
  return {documents,receipt:'editorial-receipt-'+key};
}

export function revisePersianCopy(current,fa,expected) {
  const {title,excerpt,seoTitle,seoDescription} = fa;
  const snapshot = [current.title,current.excerpt,current.seoTitle,current.seoDescription,
    current.body.map(b=>b.children?.[0]?.text??b.caption)];
  if (current.language!=='fa' || current.slug.current!==fa.slug.current ||
      createHash('sha256').update(JSON.stringify(snapshot)).digest('hex')!==expected) {
    throw Error('Published Persian copy has changed. Check Studio before revising.');
  }
  const images = current.body.filter(b=>b._type==='image');
  let i = 0;
  const body = fa.body.map(b=>b._type==='image' ? {...b,asset:images[i++]?.asset} : b);
  if (i!==images.length || images.some(b=>!b.asset?._ref)) throw Error('Image mismatch');
  return {id:current._id,ifRevisionID:current._rev,set:{title,excerpt,seoTitle,seoDescription,body}};
}

async function run() {
  const dirs = (await readdir('editorial',{withFileTypes:true})).filter(d=>d.isDirectory());
  if (!dirs.length) return;
  const token = process.env.SANITY_CONTENT_TOKEN;
  if (!token) throw Error('SANITY_CONTENT_TOKEN is required to import articles');
  const headers = {Authorization:'Bearer '+token};
  async function request(path,options={}) {
    const response=await fetch(api+path,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(30000)});
    if (!response.ok) throw Error('Sanity request failed: '+response.status);
    return response.json();
  }
  async function query(q,params) {
    const args=new URLSearchParams({query:q,perspective:'published'});
    for (const [key,value] of Object.entries(params)) args.set('$'+key,JSON.stringify(value));
    return (await request('/data/query/production?'+args)).result;
  }
  for (const dir of dirs.sort((a,b)=>a.name.localeCompare(b.name))) {
    const base='editorial/'+dir.name+'/';
    const bundle=JSON.parse(await readFile(base+'article.json','utf8'));
    const now=new Date().toISOString();
    const {documents,receipt}=prepare(bundle,'pending',now);
    const previous = await query('*[_id == $receipt][0]{_rev,faCopyUpdated}',{receipt});
    if (previous) {
      if (bundle.fa.previousCopyHash && !previous.faCopyUpdated) {
        const fa = documents[0];
        const current = await query('*[_id == $id][0]',{id:fa._id});
        if (!current) continue; // Never recreate unpublished articles.
        const patch = revisePersianCopy(current,fa,bundle.fa.previousCopyHash);
        const mutations = [{patch},{patch:{id:receipt,ifRevisionID:previous._rev,set:{faCopyUpdated:true}}}];
        await request('/data/mutate/production?visibility=sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mutations})});
        console.log('Revised Persian copy:',dir.name);
      }
      continue;
    }
    for (const doc of documents) {
      if (await query('count(*[_type=="post" && language==$lang && slug.current==$slug])',{lang:doc.language,slug:doc.slug.current})) throw Error('Existing article uses this slug: '+doc.slug.current);
    }
    const files = new Set(['cover.png', ...documents[0].body.filter(b=>b._type==='image').map(b=>b.asset._ref)]);
    const assets = new Map(await Promise.all([...files].map(async file => {
      const png=await readFile(base+file);
      if (!png.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) || png.length>5_000_000) throw Error('Invalid PNG image');
      const asset=await request('/assets/images/production',{method:'POST',body:png,headers:{'Content-Type':'image/png'}});
      return [file,asset.document._id];
    })));
    for (const doc of documents) {
      doc.cover.asset=ref(assets.get('cover.png'));
      for (const block of doc.body) {
        if (block._type==='image') block.asset=ref(assets.get(block.asset._ref));
      }
    }
    const mutations=[...documents.map(create=>({create})),{create:{_id:receipt,_type:'editorialReceipt',source:bundle.source,...(bundle.fa.previousCopyHash?{faCopyUpdated:true}:{})}}];
    await request('/data/mutate/production?visibility=sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mutations})});
    console.log('Published bilingual pair:',dir.name);
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
