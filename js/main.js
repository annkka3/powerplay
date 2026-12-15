'use strict';
/* Start-up: the parent screen is reached from "Я", every other screen through the bottom bar. */
const _render = render;
render = function () {
  if (UI.tab === 'parent') {
    const app = $('#app');
    app.replaceChildren(el('main', { class: 'main wrap' }, screenParent()));
    return;
  }
  _render();
};

/* Power Play -> Hockey Power: completed plans from the existing local journal. */
(function ppPowerBridge(){
 const POWER='https://hockey-power15.vercel.app',BATCH='power-play-days-v2';
 let powerWindow=null,ackState=S;
 const ack=new Set();
 function dates(){
  if(ackState!==S){ack.clear();ackState=S}
  return Object.keys(S.days||{}).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<=today()&&dstr(new Date(d+'T12:00:00'))===d&&SHIFTS.every(s=>shiftDone(s.id,d))).sort();
 }
 function peer(){try{return powerWindow&&!powerWindow.closed?powerWindow:window.opener&&!window.opener.closed?window.opener:null}catch(e){return null}}
 function statusText(){
  const ds=dates(),n=ds.filter(d=>ack.has(d)).length;
  return !ds.length?'Пока нет дней с тремя сменами.':n===ds.length?'✓ Hockey Power подтвердил все дни ('+n+')':n?'Подтверждено '+n+' из '+ds.length+' дней.':ds.length+' дн. с тремя сменами. Ожидаем подтверждение Hockey Power.';
 }
 function paint(){document.querySelectorAll('[data-pp-power-status]').forEach(n=>{n.textContent=statusText()})}
 function sync(force=false){
  try{
   const ds=dates(),target=peer();
   if(target&&(force===true||ds.some(d=>!ack.has(d)))){
    for(let i=0;i<ds.length;i+=400)target.postMessage({type:BATCH,dates:ds.slice(i,i+400)},POWER);
    // Compatibility if a previously installed copy of Hockey Power has not updated yet.
    if(ds.includes(today())&&!ack.has(today()))target.postMessage({type:'power-play-daily-v1',date:today(),shifts:3},POWER);
   }
   paint();return ds.length>0;
  }catch(e){return false}
 }
 function openPower(){
  const target=peer();
  if(target){sync(true);try{target.focus()}catch(e){}return}
  try{powerWindow=window.open(POWER+'/?from=english','_blank');if(powerWindow){
   ack.clear();setTimeout(()=>sync(true),500);setTimeout(()=>sync(true),1500);setTimeout(()=>sync(true),3000);return;
  }}catch(e){}
  alert('Открой Hockey Power в Safari, затем перейди в Power Play из него. Для подтверждения нужна связь двух вкладок.');
 }
 function card(){
  if(!dates().length)return null;
  sync();
  return el('div',{class:'card hl stack'},
   el('b',{'data-pp-power-status':''},statusText()),
   el('button',{type:'button',class:'btn primary big block',onclick:openPower},'Синхронизировать с Hockey Power ↗'),
   el('p',{class:'small muted'},'Все дни с тремя сменами переносятся автоматически, включая прошлые дни. Повторных XP нет.'));
 }
 const oldPersist=persist;
 persist=function(){const result=oldPersist.apply(this,arguments);sync();return result};
 const oldRemote=onRemoteChange;
 onRemoteChange=function(){const result=oldRemote.apply(this,arguments);sync();return result};
 const oldToday=screenToday;
 screenToday=function(){const result=oldToday();const c=card();if(c)result.splice(1,0,c);return result};
 const oldSummary=summaryView;
 summaryView=function(){const result=oldSummary(),c=card();if(c){const body=result.querySelector('.ov-body');if(body)body.append(c)}return result};
 window.addEventListener('focus',()=>sync(true));
 window.addEventListener('pageshow',()=>sync(true));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(true)});
 window.addEventListener('message',e=>{
  if(e.origin!==POWER||!e.source||e.source!==peer())return;
  if(e.data?.type==='power-play-request-v2'){sync(true);return}
  const ds=new Set(dates());
  if(e.data?.type==='power-play-ack-v2'&&Array.isArray(e.data.dates)){for(const d of e.data.dates)if(ds.has(d))ack.add(d)}
  if(e.data?.type==='power-play-ack-v1'&&ds.has(e.data.date))ack.add(e.data.date);
  paint();
 });
 try{peer()?.postMessage({type:'power-play-ready-v2'},POWER)}catch(e){}
 sync(true);setTimeout(()=>sync(true),1200);
})();

grLoad();
render();
if (S.cfg.fk) scLoad();
// streak and achievements can change overnight; refresh when the app comes back
document.addEventListener('visibilitychange', () => { if (!document.hidden && !OV) render(); });

