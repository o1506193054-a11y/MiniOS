'use strict';
let tabs=[],serial=0,selected=0,sent='',favorites=read('favorites',[]);
const current=()=>tabs.find(t=>t.id===selected);
const searchPlaceholder=()=>'用'+engines[prefs.engine][0]+'搜索或输入网址';
function browserApp(body){
  const title=win.browser.querySelector('.appTitle');title.remove();
  const row=win.browser.querySelector('.titlebar');
  row.insertAdjacentHTML('afterbegin','<div id="tabs"></div>'+button('add','新建标签页 (Ctrl+T)','id="newTab"',18));
  $('#newTab').onclick=()=>newTab();
  $('#tabs').onwheel=e=>{if(e.deltaY){e.preventDefault();$('#tabs').scrollLeft+=e.deltaY}};
  row.querySelector('#tabs').onclick=e=>{
    let el=e.target.closest('.tab');if(!el)return;
    const id=+el.dataset.tab;
    if(e.target.closest('button'))dropTab(id);else choose(id);
  };
  body.innerHTML='<div class="toolbar">'+button('back','后退 (Alt+←)','id="back"')+button('forward','前进 (Alt+→)','id="forward"')+button('reload','刷新 (F5)','id="reload"')+button('home','主页','id="home"')+
    '<form id="address"><span id="protocol"></span><input aria-label="地址栏" id="url" spellcheck="false" autocomplete="off" placeholder="搜索或输入网址">'+button('star','收藏此页 (Ctrl+D)','id="star" type="button"')+'</form>'+
    button('bookmarks','收藏夹','id="favList"',20)+button('menu','浏览器设置','id="browserSettings"')+'</div>'+
    '<div id="webBody"><div id="progress" hidden></div><div id="surface" hidden></div><div id="webError" hidden></div>'+
    '<div id="newPage"><div class="homeContent">'+appIcon('browser',66)+
    '<form id="search">'+ico('search',21)+'<input id="query" aria-label="网页搜索" spellcheck="false" autocomplete="off"><button aria-label="搜索">'+ico('go',19)+'</button></form>'+
    '<div class="quick">'+[['百度','百','#3364ff','https://www.baidu.com/'],['必应','b','#008a91','https://www.bing.com/'],['哔哩哔哩','▻','#f35e99','https://www.bilibili.com/'],['知乎','知','#3077ea','https://www.zhihu.com/'],['GitHub','GH','#26364f','https://github.com/']].map(([n,c,color,url])=>'<button data-go="'+url+'"><span style="background:'+color+'">'+c+'</span>'+n+'</button>').join('')+
    '</div></div></div></div>';
  $('#query').placeholder=searchPlaceholder();
  $('#address').onsubmit=e=>{e.preventDefault();openWeb($('#url').value)};
  $('#search').onsubmit=e=>{e.preventDefault();openWeb($('#query').value)};
  $('.quick').onclick=e=>{let b=e.target.closest('button');if(b)openWeb(b.dataset.go)};
  $('#url').onfocus=e=>e.target.select();
  $('#url').onblur=()=>{if(current())$('#url').value=current().home?'':current().url};
  $('#back').onclick=()=>goBack();
  $('#forward').onclick=()=>goForward();
  $('#reload').onclick=()=>refreshPage();
  $('#home').onclick=()=>{if(!current().home)navigatePage('about:blank')};
  $('#star').onclick=()=>favorite();
  $('#favList').onclick=()=>bookmarkMenu();
  $('#browserSettings').onclick=()=>{openApp('settings');settingsPage('globe')};
  newTab();
}
function newTab(url){
  if(tabs.length>=20){notice('已打开 20 个标签页，请先关闭部分标签页。');return}
  const id=++serial;
  tabs.push({id,url:'',title:'',back:false,forward:false,busy:false,home:true,virtual:false,error:'',pending:''});
  choose(id);
  if(url)openWeb(url);
}
function dropTab(id){
  const idx=tabs.findIndex(t=>t.id===id);if(idx<0)return;
  post('dispose',{id});tabs.splice(idx,1);
  if(!tabs.length)return closeWin('browser');
  if(selected===id)choose(tabs[Math.min(idx,tabs.length-1)].id);else drawTabs();
}
function closeBrowser(){
  tabs.forEach(t=>post('dispose',{id:t.id}));
  tabs=[];selected=0;layout();
}
function choose(id){
  selected=id;$('#query').value='';$('#url').blur();drawBrowser(true);
  $('#tabs .active')?.scrollIntoView({inline:'nearest',block:'nearest'});
}
function domain(url){try{return new URL(url).hostname}catch{return ''}}
function drawTabs(){
  $('#tabs').innerHTML=tabs.map(t=>{
    const name=t.home?'新标签页':t.title||domain(t.url)||'正在打开';
    return '<div class="tab '+(selected===t.id?'active':'')+'" role="tab" aria-selected="'+(selected===t.id)+'" title="'+esc(name)+'" data-tab="'+t.id+'">'+
      (t.busy?'<i class="spinner"></i>':t.home?appIcon('browser',17):ico('globe',15))+'<span dir="auto">'+esc(name)+'</span>'+button('close','关闭标签页','',13)+'</div>';
  }).join('');
}
function drawBrowser(force=false){
  const t=current();if(!win.browser||!t)return;
  drawTabs();
  const addr=t.home?'':t.pending||t.url,secure=addr.startsWith('https:');
  if(force||document.activeElement!==$('#url'))$('#url').value=addr;
  $('#protocol').innerHTML=ico(t.home?'search':secure?'lock':'info',15);
  $('#protocol').title=t.home?'搜索或输入网址':secure?'HTTPS 网址':'HTTP 网址';
  $('#back').disabled=t.home&&(!t.back||t.virtual);
  $('#forward').disabled=!(t.forward||t.virtual);
  $('#reload').disabled=t.home;
  $('#reload').innerHTML=ico(t.busy?'close':'reload',17);
  $('#reload').title=t.busy?'停止加载':'刷新 (F5)';
  const saved=favorites.some(f=>f.url===t.url);
  $('#star').disabled=t.home||t.busy||!!t.error||!t.url;
  $('#star').classList.toggle('saved',saved);$('#star').innerHTML=ico('star',17,saved);
  $('#star').title=(saved?'取消收藏':'收藏此页')+' (Ctrl+D)';
  $('#newPage').hidden=!t.home;
  $('#surface').hidden=t.home||!!t.error;
  $('#progress').hidden=!t.busy;
  $('#webError').hidden=!t.error||t.home;
  if(t.error){
    $('#webError').innerHTML=ico('offline',35)+'<p>'+esc(t.error)+'</p><button class="action">重新打开</button>';
    $('#webError button').onclick=()=>openWeb(t.url);
  }
  layout();
}
function parseWeb(raw){
  let s=raw.trim();if(!s)return null;
  if(s.length>8192){notice('地址或搜索内容太长。');return null}
  if(/^\/\//.test(s))s='https:'+s;
  const local=/^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(:\d+)?(?:[/?#]|$)/i.test(s);
  if(!/^https?:\/\//i.test(s)){
    if(local)s='http://'+s;
    else if(/^[a-z][a-z\d+.-]*:/i.test(s)&&!/^[^/\s:]+\.[^/\s:]+:\d+($|[/?#])/.test(s)){
      notice('仅支持 HTTP 和 HTTPS 网址。');return null;
    }else if(/^[^\s/?#]+\.[^\s/?#]+(?:[/?#]|$)/.test(s))s='https://'+s;
    else return engines[prefs.engine][1]+encodeURIComponent(s);
  }
  try{
    const u=new URL(s);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error();
    return u.href;
  }catch{notice('请输入有效的网址，不要在网址中包含登录凭据。');return null}
}
function openWeb(raw){
  if(clearing){notice('正在清除数据，请稍后再试。');return}
  const u=parseWeb(raw);if(u)navigatePage(u);
}
function navigatePage(url){
  const t=current();if(!t)return;
  dismiss();$('#url').blur();$('#query').blur();
  Object.assign(t,{home:url==='about:blank',title:'',url,pending:url,busy:true,virtual:false,error:''});
  $('#query').value='';drawBrowser(true);post('navigate',{id:t.id,url});
}
function goBack(){
  const t=current();
  if(t.virtual)return;
  if(t.back&&!t.error)post('back',{id:t.id});
  else if(!t.home){
    if(t.busy)post('stop',{id:t.id});
    t.virtual=true;t.home=true;drawBrowser(true);
  }
}
function goForward(){
  const t=current();
  if(t.virtual){t.virtual=false;t.home=false;drawBrowser(true)}
  else if(t.forward)post('forward',{id:t.id});
}
function refreshPage(){
  const t=current();if(t.home)return;
  if(t.error)return openWeb(t.url);
  post(t.busy?'stop':'reload',{id:t.id});
}
function favorite(){
  const t=current();if(!t||$('#star').disabled)return;
  const index=favorites.findIndex(f=>f.url===t.url);
  if(index===-1)favorites.unshift({title:t.title||domain(t.url),url:t.url});
  else favorites.splice(index,1);
  if(save('favorites',favorites))notice(index===-1?'已加入收藏夹':'已取消收藏');
  drawBrowser();
}
function bookmarkMenu(){
  if(popup==='favorites')return dismiss();
  const r=$('#favList').getBoundingClientRect();
  popupAt('favorites','favorites','<h3>收藏夹</h3>'+(favorites.length?favorites.map((f,i)=>'<div><button data-fav="'+i+'" title="'+esc(f.url)+'">'+ico('globe',16)+'<span>'+esc(f.title)+'</span></button>'+button('trash','删除收藏','data-del="'+i+'"',15)+'</div>').join(''):'<p>点击地址栏的星标收藏网页。</p>'),w=>r.right-w,r.bottom+5);
  pop.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.fav){dismiss();openWeb(favorites[+b.dataset.fav].url)}
    if(b.dataset.del){favorites.splice(+b.dataset.del,1);save('favorites',favorites);dismiss();drawBrowser();bookmarkMenu()}
  };
}
function browserKey(key,ctrl,shift,alt){
  const k=key.toLowerCase();
  if(ctrl&&k==='l'){post('focus');$('#url').focus();$('#url').select()}
  else if(ctrl&&k==='t')newTab();
  else if(ctrl&&k==='w')dropTab(selected);
  else if(ctrl&&k==='d')favorite();
  else if(ctrl&&k==='tab')choose(tabs[(tabs.indexOf(current())+(shift?-1:1)+tabs.length)%tabs.length].id);
  else if((ctrl&&k==='r')||k==='f5')refreshPage();
  else if(alt&&k==='arrowleft')goBack();
  else if(alt&&k==='arrowright')goForward();
  else return false;
  return true;
}

function browserMessage(m){
  if(m.type==='cleared'){
    clearing=false;
    if($('#clearData'))settingsPage('globe',true);
    notice(m.ok?'浏览数据已清除':'无法清除浏览数据，请重试。');return;
  }
  if(!win.browser)return;
  if(m.type==='key'){browserKey(m.key,true,m.shift,false);return}
  const t=tabs.find(item=>item.id===m.id);if(!t)return;
  switch(m.type){
    case 'pagefocus':dismiss();focusWin('browser');return;
    case 'popup':if(m.id===selected)newTab(m.url);return;
    case 'loading':
      t.busy=true;t.pending=m.url;t.error='';
      if(!t.virtual)t.home=m.url==='about:blank';
      break;
    case 'error':
      t.busy=false;t.pending='';t.error=m.text;
      break;
    case 'page':
      t.back=m.back;t.forward=m.forward;t.busy=m.busy;
      if(!t.pending||m.url===t.pending||!m.busy){
        t.url=m.url;t.title=m.title;
        if(!t.virtual)t.home=!m.url||m.url==='about:blank';
        t.pending='';
      }
      break;
    default:return;
  }
  if(m.id===selected)drawBrowser();else drawTabs();
}
function browserLayout(){
  const w=win.browser,t=current(),scale=window.devicePixelRatio;
  const data={id:0};
  if(w&&!w.hidden&&t&&!t.home&&!t.error){
    const px=n=>Math.round(n*scale);
    const rect=el=>{const r=el.getBoundingClientRect();return [px(r.x),px(r.y),px(r.right)-px(r.x),px(r.bottom)-px(r.y)]};
    data.box=rect($('#surface'));data.id=t.id;
    data.cuts=[...Object.values(win).filter(o=>+o.style.zIndex>+w.style.zIndex),pop,$('#toast')].filter(o=>!o.hidden).map(o=>[...rect(o),px(parseFloat(getComputedStyle(o).borderRadius)||0)]);
  }
  const stamp=JSON.stringify(data);
  if(stamp!==sent){sent=stamp;post('layout',data)}
}
post('ready');
