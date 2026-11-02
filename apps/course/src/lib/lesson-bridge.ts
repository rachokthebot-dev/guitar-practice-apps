// The lessons are built by the interactive-study-guide skill, whose engine
// keeps a chapter's progress in localStorage. Rather than edit that engine,
// the lesson route injects this script ahead of it:
//
//   1. Seed localStorage from the database, so the database is the source of
//      truth and progress follows you between devices.
//   2. Mirror every write under the course's key prefix back to the API.
//
// Writes go one at a time, newest last. A write is marked pending until the
// server confirms it. If the page reloads
// before that (the engine's reset button reloads immediately), the pending
// local value wins over the possibly stale database copy, and is sent again.

export function bridgeScript(key: string, dbValue: string | null, apiPath: string): string {
  const K = JSON.stringify(key);
  const V = JSON.stringify(dbValue);
  const API = JSON.stringify(apiPath);
  return `<script>(function(){
var K=${K},V=${V},API=${API},P='course.pending.';
var ls;try{ls=window.localStorage;}catch(e){return;}
var set=Storage.prototype.setItem;
// One request in flight at a time, newest value last: the engine writes on
// every answer, and parallel PUTs could land out of order.
var busy=false,queued=null;
function send(k,v){
  set.call(ls,P+k,'1');
  if(busy){queued=v;return;}
  busy=true;
  fetch(API,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({key:k,value:v}),keepalive:true})
    .then(function(r){return r.ok;},function(){return false;})
    .then(function(ok){
      busy=false;
      if(queued!==null){var n=queued;queued=null;send(k,n);}
      else if(ok)ls.removeItem(P+k);
    });
}
try{
  if(ls.getItem(P+K)&&ls.getItem(K)!==null){send(K,ls.getItem(K));}
  else if(V===null){ls.removeItem(K);}
  else{set.call(ls,K,V);}
}catch(e){}
Storage.prototype.setItem=function(k,v){
  set.call(this,k,v);
  if(this===ls&&k===K)send(k,String(v));
};
})();</script>`;
}

/** A pinned way back to the app, since a lesson page has no app shell. */
export const BACK_LINK = `<a href="/course" style="position:fixed;top:12px;left:12px;z-index:50;font:600 13px/1 system-ui,-apple-system,sans-serif;color:#141413;background:#FFF;border:1.5px solid #D1CFC5;border-radius:999px;padding:9px 14px;text-decoration:none;box-shadow:0 4px 14px rgba(20,20,19,.08)">← Course</a>`;
