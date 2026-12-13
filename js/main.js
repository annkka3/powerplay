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

/* Power Play -> Hockey Power: transfer only the completed daily plan, on this device. */
(function ppPowerBridge(){
 const POWER='https://hockey-power15.vercel.app',TYPE='power-play-daily-v1';
 let ackDay='',ackState=null;
 function complete(){return shiftsToday()===3}
 function acknowledged(){return ackDay===today()&&ackState===S}
 function sync(){
  if(!complete())return false;
  try{
   if(window.opener&&!window.opener.closed&&!acknowledged()){
    window.opener.postMessage({type:TYPE,date:today(),shifts:3},POWER);
   }
  }catch(e){/* Safari may separate windows; the return link remains available. */}
  return true;
 }
 function statusText(){return acknowledged()?'✓ 40 XP засчитано в Hockey Power':'✓ Все три смены завершены · +40 XP Hockey Power'}
 function card(){
  if(!sync())return null;
  return el('div',{class:'card hl stack'},
   el('b',{'data-pp-power-status':''},statusText()),
   el('a',{class:'btn primary big block',href:POWER+'/#english-complete='+today(),style:{display:'block',textAlign:'center',textDecoration:'none'}},'Вернуться в Hockey Power ↗'),
   el('p',{class:'small muted'},'Отметка за английский передаётся без ручной галочки, один раз в день. Если окна разделены, нажми кнопку возврата.'));
 }
 const oldPersist=persist;
 persist=function(){const result=oldPersist.apply(this,arguments);sync();return result};
 const oldRemote=onRemoteChange;
 onRemoteChange=function(){const result=oldRemote.apply(this,arguments);sync();return result};
 const oldToday=screenToday;
 screenToday=function(){const result=oldToday();const c=card();if(c)result.splice(1,0,c);return result};
 const oldSummary=summaryView;
 summaryView=function(){const result=oldSummary(),c=card();if(c){const body=result.querySelector('.ov-body');if(body)body.append(c)}return result};
 window.addEventListener('focus',sync);
 window.addEventListener('pageshow',sync);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)sync()});
 window.addEventListener('message',function(e){
  if(e.origin!==POWER||e.source!==window.opener||!e.data||e.data.type!=='power-play-ack-v1'||e.data.date!==today()||!complete())return;
  ackDay=e.data.date;ackState=S;
  document.querySelectorAll('[data-pp-power-status]').forEach(function(n){n.textContent=statusText()});
 });
 sync();
})();

grLoad();
render();
if (S.cfg.fk) scLoad();
// streak and achievements can change overnight; refresh when the app comes back
document.addEventListener('visibilitychange', () => { if (!document.hidden && !OV) render(); });
