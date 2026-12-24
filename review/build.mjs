import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {scenarios} from './scenarios.mjs';
const root=new URL('../',import.meta.url);
const read=x=>readFileSync(new URL(x,root),'utf8');
const engine=read('replay.mjs').replace('export function replay','function replay');
if(engine.includes('</script'))throw new Error('Unsafe source insertion');
const pin=JSON.parse(read('fresh-proof/pin.json'));
const verified=JSON.parse(read('fresh-proof/verification.json'));
const pack=readFileSync(new URL('fresh-proof/skills.v5',root));
if(createHash('sha256').update(pack).digest('hex')!==pin.sha256)throw Error('Saved pack is not pinned');
const evidence={pin,verified,pack:pack.toString('base64')};
const encode=o=>JSON.stringify(o).replace(/</g,'\\u003c');
let html=read('review/template.html');
html=html.replace('/*__ENGINE__*/',()=>engine).replace('/*__SCENARIOS__*/',()=>encode(scenarios)).replace('/*__EVIDENCE__*/',()=>encode(evidence));
const name=fileURLToPath(new URL('review.html',root));
if(process.argv.includes('--check')){
 if(readFileSync(name,'utf8')!==html)throw Error('review.html out of date; run node review/build.mjs');
 console.log('Review includes the current replay engine and the exact pinned pack.');
}else{writeFileSync(name,html);console.log('Wrote self-contained review.html')}
