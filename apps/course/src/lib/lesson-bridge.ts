// The lessons are built by the interactive-study-guide skill, whose engine
// keeps a chapter's progress in localStorage. Rather than edit that engine,
// the lesson route injects this script ahead of it:
//
//   1. Seed localStorage from the database, so the database is the source of
//      truth and progress follows you between devices.
//   2. Mirror every write under the course's key prefix back to the API.
//
import type { Dict } from "@/i18n/ui";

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

export interface LessonContext {
  /** The day module that opened the lesson, e.g. "/course/week/1/day/3". */
  from: string | null;
  /** Which part of the lesson that day asks for: "c3" or "quiz". */
  part: string | null;
  /** Shown inside the day page: only that part, no page chrome. */
  embed: boolean;
}

/** Reads ?from= and ?part=, accepting only the shapes the day modules send. */
export function lessonContext(url: URL): LessonContext {
  const from = url.searchParams.get("from");
  const part = url.searchParams.get("part");
  return {
    from: from && /^\/course\/week\/\d{1,2}\/day\/[1-7]$/.test(from) ? from : null,
    part: part && /^(c\d|quiz)$/.test(part) ? part : null,
    embed: url.searchParams.get("embed") === "1",
  };
}

/**
 * The lesson page has no app shell, so this adds the way back: a link at the
 * start of the progress rail (to the day module that opened the lesson, or
 * the course home), and — when a day sent you here for one part — a bar at
 * the bottom saying which part is today's and taking you back after it.
 * Sections get a scroll margin so a jump to #c3 lands below the sticky rail.
 */
export function lessonChrome(
  ctx: LessonContext,
  resume: { key: string; saved: string | null; api: string },
  t: Dict["lesson"],
): { head: string; tail: string } {
  if (ctx.embed && ctx.part) return embedChrome(ctx.part);
  const day = ctx.from ? /day\/(\d)$/.exec(ctx.from)![1] : null;
  const back = ctx.from ? { href: ctx.from, label: t.backDay(day!) } : { href: "/course", label: t.backCourse };
  const partLabel = ctx.part === "quiz" ? t.partQuiz : ctx.part ? t.partChunk(ctx.part.slice(1)) : null;
  const head = `<style>
section{scroll-margin-top:72px}
.course-back{flex:none;font:600 13px/1 system-ui,-apple-system,sans-serif;color:#141413;background:#FFF;border:1.5px solid #D1CFC5;border-radius:999px;padding:7px 12px;text-decoration:none;margin-right:6px}
.course-back:hover{border-color:#141413}
.course-today{position:fixed;left:0;right:0;bottom:0;z-index:40;background:#141413;color:#FAF9F5;font:500 14px/1.4 system-ui,-apple-system,sans-serif;padding:12px 16px calc(12px + env(safe-area-inset-bottom));display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
.course-today a{color:#141413;background:#FAF9F5;border-radius:999px;padding:8px 14px;font-weight:600;text-decoration:none;white-space:nowrap}
body.has-today{padding-bottom:72px}
.course-resume{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:45;background:#FFF;border:1.5px solid #D1CFC5;border-radius:999px;box-shadow:0 8px 24px rgba(20,20,19,.12);padding:8px 8px 8px 16px;font:500 14px/1.3 system-ui,-apple-system,sans-serif;color:#141413;display:flex;gap:10px;align-items:center;max-width:calc(100vw - 32px);transition:opacity .4s}
.has-today .course-resume{bottom:84px}
.course-resume button{font:600 13px/1 system-ui,-apple-system,sans-serif;border:0;background:#141413;color:#FAF9F5;border-radius:999px;padding:8px 12px;min-height:36px;cursor:pointer;white-space:nowrap}
@media (max-width:560px){.course-resume button{min-height:44px;padding:8px 14px}}
</style>`;
  const bar = ctx.from && partLabel
    ? `<div class="course-today" role="region" aria-label="${t.todayAria}"><span>${t.todayBar(partLabel)}</span><a href="${back.href}">${t.backToDay(day!)}</a></div>`
    : "";
  const tail = `${bar}<script>(function(){
var rail=document.querySelector('.rail-in');var a=document.createElement('a');
a.className='course-back';a.href=${JSON.stringify(back.href)};a.textContent=${JSON.stringify(back.label)};
if(rail)rail.insertBefore(a,rail.firstChild);else{a.style.cssText='position:fixed;top:10px;left:10px;z-index:50';document.body.appendChild(a);}
${bar ? "document.body.classList.add('has-today');" : ""}
// Reading position: remember the last section you reached, and come back to it
// when the lesson is opened without a #section of its own.
var KEY=${JSON.stringify(resume.key)},API=${JSON.stringify(resume.api)},SAVED=${JSON.stringify(resume.saved)};
var secs=[].slice.call(document.querySelectorAll('section[id]'));
var current=null,timer=null;
function where(){var at=null;for(var i=0;i<secs.length;i++){if(secs[i].getBoundingClientRect().top<=140)at=secs[i].id;}return at;}
window.addEventListener('scroll',function(){
  var s=where();if(!s||s===current)return;current=s;
  clearTimeout(timer);timer=setTimeout(function(){
    fetch(API,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({key:KEY,value:JSON.stringify({section:current})}),keepalive:true}).catch(function(){});
  },1200);
},{passive:true});
var NAMES=${JSON.stringify(t.names)},CHUNK=${JSON.stringify(t.chunk('#'))},RESUMED=${JSON.stringify(t.resumed)},TOP=${JSON.stringify(t.fromTop)};
if(!location.hash&&SAVED&&SAVED!=='c1'&&document.getElementById(SAVED)){
  requestAnimationFrame(function(){
    document.getElementById(SAVED).scrollIntoView();current=SAVED;
    var t=document.createElement('div');t.className='course-resume';t.setAttribute('role','status');
    t.innerHTML='<span>'+RESUMED+' <strong>'+(NAMES[SAVED]||CHUNK.replace('#',SAVED.slice(1)))+'</strong></span><button type="button">'+TOP+'</button>';
    t.querySelector('button').onclick=function(){window.scrollTo(0,0);t.remove();};
    document.body.appendChild(t);
    setTimeout(function(){t.style.opacity='0';setTimeout(function(){t.remove();},500);},7000);
  });
}
})();</script>`;
  return { head, tail };
}

/**
 * Inside the day page (an iframe): show only today's part — its reading,
 * model, guitar task and checkpoint — with no rail, header, footer or
 * "continue reading" link. The day page sizes the frame to fit.
 */
function embedChrome(part: string): { head: string; tail: string } {
  const head = `<style>
.rail,.masthead,footer,section:not(#${part}),.check a.btn[href^="#"]{display:none!important}
html,body{background:transparent}
.wrap{padding-bottom:8px!important}
section#${part}{margin-top:0!important;padding-top:4px!important;border-top:0!important}
</style>`;
  // The day page measures this document itself (same origin), so nothing to send.
  const tail = "";
  return { head, tail };
}
