const ALLOWED=new Map([['PACKED',new Set(['IN_TRANSIT','CANCELLED'])],['IN_TRANSIT',new Set(['DELIVERED','CANCELLED'])],['DELIVERED',new Set()],['CANCELLED',new Set()]]);
const key=(...xs)=>JSON.stringify(xs);
const str=x=>typeof x==='string'&&x.length>0&&x.length<=200;
export function replay(events){
 if(!Array.isArray(events)||events.length>100000)throw Error('expected bounded event array');
 const byId=new Map(), entities=new Map();
 function entity(e){const k=key(e.producer,e.entity);if(!entities.has(k))entities.set(k,{producer:e.producer,entity:e.entity,versions:new Map(),conflicts:new Set()});return entities.get(k)}
 for(const e of events){
  if(!e||!str(e.producer)||!str(e.eventId)||!str(e.entity)||!Number.isSafeInteger(e.version)||e.version<1||!ALLOWED.has(e.state))throw Error('invalid event');
  const payload={producer:e.producer,eventId:e.eventId,entity:e.entity,version:e.version,state:e.state};
  const k=key(e.producer,e.eventId), signature=JSON.stringify(payload);
  if(!byId.has(k))byId.set(k,new Map());
  byId.get(k).set(signature,payload); entity(payload);
 }
 for(const variants of byId.values()){
  if(variants.size>1){for(const e of variants.values())entity(e).conflicts.add('EVENT_ID_COLLISION');continue;}
  const e=variants.values().next().value, o=entity(e);
  if(!o.versions.has(e.version))o.versions.set(e.version,[]);
  o.versions.get(e.version).push(e);
 }
 const res=[];
 for(const o of entities.values()){
  let status='READY',state=null,confirmedVersion=0,reason=null;
  for(const v of o.versions.values())if(v.length>1)o.conflicts.add('SEQUENCE_COLLISION');
  if(o.conflicts.size){status='HOLD';reason=[...o.conflicts].sort().join('+')}
  else for(const n of [...o.versions.keys()].sort((a,b)=>a-b)){
   const e=o.versions.get(n)[0];
   if(n!==confirmedVersion+1){status='PENDING';reason='MISSING_VERSION_'+(confirmedVersion+1);break}
   if(state===null?e.state!=='PACKED':!ALLOWED.get(state).has(e.state)){status='HOLD';reason='INVALID_TRANSITION_'+n;break}
   confirmedVersion=n;state=e.state;
  }
  res.push({producer:o.producer,entity:o.entity,status,confirmedVersion,state,reason});
 }
 return res.sort((a,b)=>key(a.producer,a.entity)<key(b.producer,b.entity)?-1:key(a.producer,a.entity)>key(b.producer,b.entity)?1:0);
}
