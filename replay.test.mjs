import test from 'node:test';import assert from 'node:assert/strict';import {replay} from './replay.mjs';
const e=(id,v,state,entity='parcel-A',producer='P')=>({producer,entity,eventId:id,version:v,state});
const p=e('e1',1,'PACKED'), t=e('e2',2,'IN_TRANSIT'), d=e('e3',3,'DELIVERED');
test('duplicates and permutation yield same result',()=>{let count=0;for(const a of [p,t,d])for(const b of [p,t,d])for(const c of [p,t,d])if(new Set([a,b,c]).size===3){const x=replay([a,b,c,a,c]);assert.equal(x[0].state,'DELIVERED');assert.equal(x[0].confirmedVersion,3);assert.equal(x[0].status,'READY');count++}assert.equal(count,6)});
test('gap holds later event pending; arrival order irrelevant',()=>{assert.deepEqual(replay([d,p])[0],{producer:'P',entity:'parcel-A',status:'PENDING',confirmedVersion:1,state:'PACKED',reason:'MISSING_VERSION_2'})});
test('conflicting ID is never silently resolved and holds both',()=>{const x=replay([p,e('e1',2,'DELIVERED','parcel-B')]);assert.equal(x.length,2);for(const row of x){assert.equal(row.status,'HOLD');assert.equal(row.reason,'EVENT_ID_COLLISION')}});
test('distinct ID at same version is a collision even if state agrees',()=>{assert.equal(replay([p,e('e4',1,'PACKED')])[0].reason,'SEQUENCE_COLLISION')});
test('producer namespace is independent',()=>{const x=replay([p,e('e1',1,'PACKED','parcel-A','Q')]);assert.equal(x.length,2);assert(x.every(r=>r.status==='READY'))});
test('terminal state cannot be overwritten',()=>{const x=replay([p,e('e2',2,'CANCELLED'),d])[0];assert.equal(x.state,'CANCELLED');assert.equal(x.status,'HOLD');assert.equal(x.confirmedVersion,2)});
test('invalid starting version is held or pending',()=>{assert.equal(replay([e('b',1,'DELIVERED')])[0].status,'HOLD');assert.equal(replay([t])[0].status,'PENDING')});
test('malformed data refuses to calculate',()=>{for(const x of [null,{},[{...p,version:0}],[{...p,state:'UNKNOWN'}],[{...p,eventId:''}]])assert.throws(()=>replay(x))});
test('exhaustive single-entity streams match independent sequential state oracle',()=>{
 const states=['PACKED','IN_TRANSIT','DELIVERED','CANCELLED'], next={START:['PACKED'],PACKED:['IN_TRANSIT','CANCELLED'],IN_TRANSIT:['DELIVERED','CANCELLED'],DELIVERED:[],CANCELLED:[]};let count=0;
 for(let mask=1;mask<256;mask++)for(let code=0;code<64;code++){
  // 3-state combinations plus an optional later terminal event; mask covers subsets.
  const all=Array.from({length:4},(_,i)=>e('id'+i,i+1,i===3?states[(mask>>4)&3]:states[(code>>(2*i))&3]));
  const xs=all.filter((_,i)=>(mask&(1<<i))!==0); if(!xs.length)continue;
  let last=0,s='START',status='READY',reason=null;
  for(let i=0;i<4;i++){const current=xs.find(x=>x.version===i+1);
   if(!current){if(xs.some(x=>x.version>i+1)){status='PENDING';reason='MISSING_VERSION_'+(i+1)}break}
   if(!next[s].includes(current.state)){status='HOLD';reason='INVALID_TRANSITION_'+(i+1);break}
   s=current.state;last=i+1;
  }
  const got=replay([...xs].reverse().concat(xs[0]))[0];
  assert.deepEqual({state:got.state,confirmedVersion:got.confirmedVersion,status:got.status,reason:got.reason},{state:s==='START'?null:s,confirmedVersion:last,status,reason});count++;
 }
 assert.equal(count,15360);
});
