'use strict';
const host=window.chrome.webview;
function post(op,detail={}){host.postMessage({op,...detail})}
const apps={browser:'浏览器',settings:'设置',notes:'便笺',calc:'计算器'};
const win={}, defaults={theme:'light',wall:'lake',clock:true,icons:true,h24:true,engine:'bing',accent:'#3867e9'};
const pop=$('#pop'), desk=$('#desk'), dock=$('#dock'), space=$('#space');
let zIndex=10, system={}, popup='', noticeTimer, lastDay='', layoutFrame=0;
function read(name,fallback){
  try{return JSON.parse(localStorage.getItem('mini.'+name))??fallback}catch{return fallback}
}
function save(name,data){
  try{localStorage.setItem('mini.'+name,JSON.stringify(data));return true}
  catch{notice('本机存储空间不足，更改未保存。');return false}
}
const prefs={...defaults,...read('prefs',{})};
function appearance(){
  document.body.dataset.theme=prefs.theme;
  document.documentElement.style.setProperty('--accent',prefs.accent);
  $('#wall').className='wall '+prefs.wall;
  $('#clock').hidden=!prefs.clock;
  $('#shortcuts').hidden=!prefs.icons;
  drawTime();
}
function notice(text){
  const t=$('#toast'); clearTimeout(noticeTimer);
  t.textContent=text; t.hidden=false; layout();
  noticeTimer=setTimeout(()=>{t.hidden=true;layout()},2600);
}
function logo(size=24){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 64 64">'+mark+'</svg>'}
$('#mark').innerHTML=logo(25);
$('#shortcuts').innerHTML=Object.keys(apps).map(id=>'<button data-open="'+id+'" class="shortcut" title="打开'+apps[id]+'">'+appIcon(id,50)+apps[id]+'</button>').join('');
dock.innerHTML=['start','|','browser','notes','calc','settings','|','calendar'].map(id=>id==='|'?'<i class="rule"></i>':
  '<button data-dock="'+id+'" aria-label="'+(apps[id]||{start:'开始',calendar:'日历'}[id])+'">'+appIcon(id)+'</button>').join('');
$('#edges').innerHTML=['w','e','n','nw','ne','s','sw','se'].map((e,i)=>'<b class="'+e+'" data-edge="'+(i+10)+'"></b>').join('');
$('#edges').onpointerdown=e=>{if(e.target.dataset.edge)post('drag',{id:+e.target.dataset.edge})};
$('#handle').onpointerdown=e=>{if(!e.button&&e.detail<2)post('drag',{id:2})};
$('#handle').ondblclick=()=>post('wide');
$('#brand').onclick=()=>startMenu('top');
$('#active').onclick=()=>showDesktop();
$('#barTime').onclick=()=>calendar('top');
$('#clock').onclick=()=>calendar('clock');
$('#battery').onclick=()=>notice($('#battery').title);
$('#net').onclick=()=>notice($('#net').title);
function updateSystem(m){
  system=m;
  $('#net').innerHTML=ico(m.online?'network':'offline',17);
  $('#net').title=m.online?'网络已连接':'未连接网络';
  $('#battery').hidden=m.battery<0;
  $('#battery').title=(m.plugged?'已接通电源 · ':'剩余电量 ')+m.battery+'%';
  $('#battery').innerHTML='<svg viewBox="0 0 27 14" width="23"><rect x="1" y="1" width="22" height="12" rx="3" stroke="currentColor" fill="none" stroke-width="1.4"/><rect x="3" y="3" rx="1.5" width="'+Math.max(0,m.battery*.18)+'" height="8" fill="'+(m.battery<15?'#ffb09a':'currentColor')+'"/><rect x="24.5" y="5" width="2" height="4" rx="1" fill="currentColor"/></svg>';
  $('#edges').hidden=m.wide||m.full;
  $('#hostBtns').innerHTML=button(m.full?'small':'full',m.full?'退出全屏 (F11)':'全屏 (F11)','data-host="full"',15)+
    button('min','最小化','data-host="min"',16)+button(m.wide||m.full?'restore':'max',m.wide||m.full?'还原':'最大化','data-host="wide"',14)+button('close','退出 Mini OS','data-host="exit"',17);
  if ($('#fullToggle'))$('#fullToggle').checked=m.full;
}
function pad(n){return String(n).padStart(2,'0')}
function dayText(d){return (d.getMonth()+1)+'月'+d.getDate()+'日　星期'+'日一二三四五六'[d.getDay()]}
function drawTime(){
  const d=new Date(),h=d.getHours(),t=pad(prefs.h24?h:(h%12||12))+':'+pad(d.getMinutes()),ampm=prefs.h24?'':(h<12?'上午':'下午');
  $('#bigTime').textContent=t;
  $('#bigDate').textContent=dayText(d)+(ampm?'　'+ampm:'');
  $('#barTime').textContent=ampm+(ampm?' ':'')+t;
  $('#barTime').title=d.getFullYear()+'年'+dayText(d);
  if(lastDay!==d.toDateString()){
    $$('.daynum').forEach(el=>el.textContent=d.getDate());lastDay=d.toDateString();
  }
}
setInterval(drawTime,5000);
function dismiss(){
  pop.hidden=true; popup=''; pop.innerHTML=''; pop.onclick=null;pop.oninput=null;
  $$('[data-dock].on').forEach(el=>el.classList.remove('on'));
  layout();
}
function popupAt(name,cls,html,x,y){
  dismiss(); popup=name; pop.className='panel '+cls; pop.innerHTML=html;
  pop.hidden=false;
  let w=pop.offsetWidth,h=pop.offsetHeight;
  pop.style.left=Math.max(8,Math.min(innerWidth-w-8,typeof x==='function'?x(w):x))+'px';
  pop.style.top=Math.max(39,Math.min(innerHeight-h-8,typeof y==='function'?y(h):y))+'px';
  layout();
}
function startMenu(where){
  if(popup==='start')return dismiss();
  const top=where==='top';
  popupAt('start','launcher','<label class="searchbox">'+ico('search')+'<input id="find" placeholder="查找应用或搜索网页" autocomplete="off"></label>'+
    '<h3>应用</h3><div class="launchGrid">'+Object.keys(apps).map(id=>'<button data-open="'+id+'">'+appIcon(id,47)+apps[id]+'</button>').join('')+'</div>'+
    '<button id="webSearch" hidden>'+ico('search')+'在浏览器中搜索</button>'+
    '<div class="launchFoot"><span>'+logo(21)+' Mini OS</span><button data-host="exit">'+ico('power',16)+' 退出</button></div>',
    top?10:w=>(innerWidth-w)/2,top?42:h=>dock.offsetTop-h-10);
  $('[data-dock=start]').classList.add('on');
  const f=$('#find'); f.focus();
  f.oninput=()=>{
    const term=f.value.trim().toLowerCase();
    $$('.launchGrid button').forEach(b=>b.hidden=!(b.dataset.open+' '+b.textContent).includes(term));
    $('#webSearch').hidden=!!$('.launchGrid button:not([hidden])');
  };
  const go=()=>{let q=f.value.trim();openApp('browser');if(q)openWeb(q)};
  f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){let b=$('.launchGrid button:not([hidden])');if(b)b.click();else go()}};
  $('#webSearch').onclick=go;
}
function calendar(anchor){
  if(popup==='calendar')return dismiss();
  let today=new Date(),d=new Date(today.getFullYear(),today.getMonth(),1);
  function month(){
    const yr=d.getFullYear(),m=d.getMonth(),skip=(d.getDay()+6)%7,end=new Date(yr,m+1,0).getDate();
    let cells=Array.from('一二三四五六日',s=>'<small>'+s+'</small>').join('');
    for(let i=1-skip;i<=42-skip;i++){
      let date=new Date(yr,m,i);
      cells+='<span class="'+(i<1||i>end?'faint':date.toDateString()===today.toDateString()?'today':'')+'">'+date.getDate()+'</span>';
    }
    const el=anchor==='clock'?$('#clock'):anchor==='top'?$('#barTime'):$('[data-dock=calendar]');
    let r=el.getBoundingClientRect();
    popupAt('calendar','calendar','<div class="month"><strong>'+yr+'年 '+(m+1)+'月</strong>'+button('left','上个月','id="prev"')+'<button id="today">今天</button>'+button('right','下个月','id="next"')+'</div><div class="days">'+cells+'</div>',w=>r.left+(r.width-w)/2,h=>anchor==='dock'?r.top-h-20:r.bottom+8);
    $('[data-dock=calendar]').classList.add('on');
    $('#prev').onclick=()=>{d.setMonth(m-1);month()};
    $('#next').onclick=()=>{d.setMonth(m+1);month()};
    $('#today').onclick=()=>{d=new Date(today.getFullYear(),today.getMonth(),1);month()};
  }
  month();
}

function layout(){
  if(layoutFrame)return;
  layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;browserLayout()});
}
function focusWin(id){
  const w=win[id]; if(!w||w.hidden)return;
  if(!w.classList.contains('front'))w.style.zIndex=++zIndex;
  for(const a in win)win[a].classList.toggle('front',a===id);
  $('#active').textContent=apps[id];
  $$('[data-dock]').forEach(b=>b.classList.toggle('current',b.dataset.dock===id));
  layout();
}
function refresh(){
  const top=Object.keys(win).filter(id=>!win[id].hidden).sort((a,b)=>+win[b].style.zIndex- +win[a].style.zIndex)[0];
  if(top)focusWin(top);
  else{$('#active').textContent='桌面';$$('.current').forEach(b=>b.classList.remove('current'));layout()}
}
const sizes={browser:[1050,686,560,335],settings:[800,554,540,327],notes:[464,474,315,245],calc:[327,456,269,330]};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function fit(w,r){
  let W=space.clientWidth,H=space.clientHeight;
  let size=sizes[w.dataset.id];
  let width=clamp(r.width,Math.min(size[2],W),W),height=clamp(r.height,Math.min(size[3],H),H);
  let left=clamp(r.left,0,W-width),top=clamp(r.top,0,H-height);
  Object.assign(w.style,{left:Math.round(left)+'px',top:Math.round(top)+'px',width:Math.round(width)+'px',height:Math.round(height)+'px'});
  layout();
}
function openApp(id){
  if(!apps[id])return;
  dismiss();
  if(!win[id]){
    const w=win[id]=document.createElement('article');
    w.className='window '+id; w.dataset.id=id;
    w.setAttribute('aria-label',apps[id]);
    w.innerHTML='<div class="titlebar"><span class="appTitle">'+appIcon(id,21)+apps[id]+'</span><div class="grab"></div><div class="winBtns">'+
      button('min','最小化','data-win="min"',15)+button('max','最大化','data-win="max"',14)+button('close','关闭','data-win="close"',17)+
      '</div></div><div class="appBody"></div>'+['l','r','t','b','lt','rt','lb','rb'].map(dir=>'<i class="resize '+dir+'" data-resize="'+dir+'"></i>').join('');
    space.append(w);
    const [W,H]=sizes[id], offset={browser:0,settings:0,notes:65,calc:-92}[id];
    const width=Math.min(W,space.clientWidth-40),height=Math.min(H,space.clientHeight-30);
    fit(w,{width,height,left:(space.clientWidth-width)/2+offset,top:(space.clientHeight-height)/2});
    w.onpointerdown=()=>focusWin(id);
    w.querySelector('.titlebar').ondblclick=e=>{if(!e.target.closest('button,input,.tab'))toggleMax(w)};
    w.querySelector('.winBtns').onclick=e=>{
      const action=e.target.closest('button')?.dataset.win;
      if(action==='min')hideWin(id);
      if(action==='max')toggleMax(w);
      if(action==='close')closeWin(id);
    };
    w.addEventListener('pointerdown',e=>{
      if(e.button||w.classList.contains('maxed'))return;
      const edge=e.target.dataset.resize;
      if(!edge&&(!e.target.closest('.titlebar')||e.target.closest('button,input,.tab')))return;
      const target=e.target, x=e.clientX,y=e.clientY,left=w.offsetLeft,top=w.offsetTop,width=w.offsetWidth,height=w.offsetHeight;
      target.setPointerCapture(e.pointerId);
      target.onpointermove=ev=>{
        const dx=ev.clientX-x,dy=ev.clientY-y;
        if(!edge)return fit(w,{width,height,left:left+dx,top:top+dy});
        const r={left,top,width,height};
        if(edge.includes('l')){r.left=clamp(left+dx,0,left+width-sizes[id][2]);r.width=width+left-r.left}
        if(edge.includes('t')){r.top=clamp(top+dy,0,top+height-sizes[id][3]);r.height=height+top-r.top}
        if(edge.includes('r'))r.width=Math.min(width+dx,space.clientWidth-left);
        if(edge.includes('b'))r.height=Math.min(height+dy,space.clientHeight-top);
        fit(w,r);
      };
      target.onlostpointercapture=()=>{target.onpointermove=null};
    });
    $('[data-dock='+id+']').classList.add('running');
    ({settings:settingsApp,browser:browserApp,calc:calcApp,notes:notesApp})[id](w.querySelector('.appBody'));
  }
  win[id].hidden=false;
  focusWin(id);
  if(id==='notes')$('#note').focus();
}
function toggleMax(w){
  let max=w.classList.toggle('maxed');
  let b=w.querySelector('[data-win=max]');
  b.innerHTML=ico(max?'restore':'max',14);
  b.title=max?'还原':'最大化';b.setAttribute('aria-label',b.title);layout();
}
function hideWin(id){win[id].hidden=true;win[id].classList.remove('front');refresh()}
function closeWin(id){
  if(id==='browser')closeBrowser();
  win[id].remove();delete win[id];
  $('[data-dock='+id+']').classList.remove('running');refresh();
}
let desktopStack=[];
function showDesktop(){
  const list=Object.keys(win).filter(id=>!win[id].hidden);
  if(list.length){desktopStack=list;list.forEach(hideWin)}
  else{desktopStack.forEach(id=>{if(win[id])win[id].hidden=false});desktopStack=[];refresh()}
}
document.addEventListener('pointerdown',e=>{
  if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('#brand,#clock,#barTime,[data-dock=start],[data-dock=calendar],#favList'))dismiss();
},true);
document.addEventListener('click',e=>{
  let b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.host)post(b.dataset.host);
  if(b.dataset.open)openApp(b.dataset.open);
  if(b.dataset.dock){
    const id=b.dataset.dock;
    if(id==='start')return startMenu('dock');
    if(id==='calendar')return calendar('dock');
    if(win[id]?.classList.contains('front'))hideWin(id);else openApp(id);
  }
});
desk.oncontextmenu=e=>{
  e.preventDefault();
  popupAt('context','context','<button id="personalize">'+ico('look')+'个性化</button><button id="toggleShortcuts">'+ico('monitor')+(prefs.icons?'隐藏':'显示')+'桌面图标</button><button id="toggleClock">'+ico('clock')+(prefs.clock?'隐藏':'显示')+'桌面时钟</button>',e.clientX,e.clientY);
  $('#personalize').onclick=()=>{openApp('settings');settingsPage('look')};
  $('#toggleShortcuts').onclick=()=>{changePref('icons',!prefs.icons);dismiss()};
  $('#toggleClock').onclick=()=>{changePref('clock',!prefs.clock);dismiss()};
};
window.addEventListener('resize',()=>{
  dismiss();
  for(const w of Object.values(win)){
    const s=w.style;
    fit(w,{width:parseInt(s.width),height:parseInt(s.height),left:parseInt(s.left),top:parseInt(s.top)});
  }
  layout();
});
document.addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key==='Escape'){
    if(popup)dismiss();else if(system.full)post('full');
    return;
  }
  if(e.key==='F11'){e.preventDefault();post('full');return}
  if(popup)return;
  if(win.browser?.classList.contains('front')&&browserKey(e.key,e.ctrlKey,e.shiftKey,e.altKey))e.preventDefault();
  else if(win.calc?.classList.contains('front')&&calcKey(e.key))e.preventDefault();
});
host.addEventListener('message',e=>{
  const m=e.data;
  if(m.type==='system')updateSystem(m);
  else if(m.type==='notice')notice(m.text);
  else if(m.type==='key'&&m.key==='F11')post('full');
  else browserMessage(m);
});
appearance();
