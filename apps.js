'use strict';
const sections={look:'个性化',clock:'时间与显示',globe:'浏览器',info:'关于'};
const wallpapers={lake:'暮色湖畔',dusk:'晚霞',forest:'松林',night:'深蓝'};
const engines={bing:['必应','https://www.bing.com/search?q='],baidu:['百度','https://www.baidu.com/s?wd='],google:['Google','https://www.google.com/search?q=']};
let clearing=false;
function changePref(k,v){
  prefs[k]=v;save('prefs',prefs);appearance();
  if(k==='engine'&&$('#query'))$('#query').placeholder=searchPlaceholder();
  if(win.settings)settingsPage($('.sidebar .sel').dataset.section,true);
}
function settingsApp(body){
  body.innerHTML='<div class="sidebar">'+Object.entries(sections).map(([id,t])=>'<button data-section="'+id+'">'+ico(id)+t+'</button>').join('')+'</div><div id="settingsPane"></div>';
  body.querySelector('.sidebar').onclick=e=>{const b=e.target.closest('button');if(b)settingsPage(b.dataset.section)};
  settingsPage('look');
}
function settingsPage(which,retain=false){
  const pane=$('#settingsPane'), prev=pane.scrollTop;
  $$('.sidebar button').forEach(b=>b.classList.toggle('sel',b.dataset.section===which));
  let html='<h1>'+sections[which]+'</h1>';
  const row=(title,sub,control)=>'<div class="settingRow"><div><strong>'+title+'</strong>'+(sub?'<p>'+sub+'</p>':'')+'</div>'+control+'</div>';
  const toggle=(k,name)=>'<input type="checkbox" class="toggle" aria-label="'+name+'" '+(k==='full'?'id="fullToggle" ':'')+'data-toggle="'+k+'" '+((k==='full'?system.full:prefs[k])?'checked':'')+'>';
  const group=s=>'<div class="group">'+s+'</div>';
  const seg=(k,list)=>'<div class="segments">'+Object.entries(list).map(([v,s])=>'<button data-k="'+k+'" data-v="'+v+'" class="'+(String(prefs[k])===v?'sel':'')+'">'+s+'</button>').join('')+'</div>';
  if(which==='look'){
    const colors={'#3867e9':'蓝色','#7954ce':'紫色','#c34576':'玫红','#0b857a':'青绿','#bf581d':'橙色'};
    let swatches='<div class="swatches">'+Object.entries(colors).map(([c,name])=>'<button data-k="accent" data-v="'+c+'" style="background:'+c+'" aria-label="'+name+'" title="'+name+'">'+(prefs.accent===c?ico('check',16):'')+'</button>').join('')+'</div>';
    html+='<h3>桌面背景</h3><div class="papers">'+Object.entries(wallpapers).map(([k,name])=>'<button data-k="wall" data-v="'+k+'" class="'+(prefs.wall===k?'chosen':'')+'"><span class="'+k+'">'+(prefs.wall===k?ico('check',18):'')+'</span>'+name+'</button>').join('')+'</div>';
    html+=group(row('外观','',seg('theme',{light:ico('sun',16)+'浅色',dark:ico('moon',16)+'深色'}))+row('主题色','',swatches));
    html+=group(row('显示桌面图标','',toggle('icons','显示桌面图标'))+row('显示桌面时钟','',toggle('clock','显示桌面时钟')));
  }else if(which==='clock'){
    html+=group(row('时钟格式','时间和日期跟随 Windows。',seg('h24',{true:'24 小时',false:'12 小时'}))+row('显示桌面时钟','点击桌面时钟可打开日历。',toggle('clock','显示桌面时钟'))+row('全屏显示','按 F11 切换窗口和全屏。',toggle('full','全屏显示')));
    html+='<h3>窗口操作</h3>'+group(row('显示桌面','点击左上角的应用名称可收起所有窗口，再次点击即可恢复。','')+row('调整窗口','拖动标题栏移动窗口，拖动边缘调整大小。双击标题栏可最大化或还原窗口。',''));
  }else if(which==='globe'){
    html+=group(row('默认搜索引擎','用于地址栏和开始菜单。','<select id="engine" aria-label="搜索引擎">'+Object.entries(engines).map(([k,v])=>'<option value="'+k+'" '+(prefs.engine===k?'selected':'')+'>'+v[0]+'</option>').join('')+'</select>'));
    html+='<h3>隐私与存储</h3>'+group(row('清除浏览数据','将关闭 Mini OS 中的网页，清除浏览记录、缓存和 Cookie，并退出登录。保留收藏、便笺和桌面设置。','<button class="action" id="clearData" '+(clearing?'disabled':'')+'>'+(clearing?'清除中…':'清除数据')+'</button>'));
    html+='<h3>快捷键</h3>'+group(row('定位地址栏','','<kbd>Ctrl + L</kbd>')+row('新建 / 关闭标签页','','<kbd>Ctrl + T / W</kbd>')+row('收藏或取消收藏当前网页','','<kbd>Ctrl + D</kbd>'));
  }else{
    html+='<div class="about"><div>'+logo(62)+'</div><h2>Mini OS</h2><p>版本 1.0.0　·　Windows x64</p></div>'+
      group(row('本机桌面','此应用在 Windows 中运行。退出 Mini OS 会关闭它的所有窗口。','')+
      row('本地数据','桌面偏好、便笺和网页数据保存在当前 Windows 用户的 %LOCALAPPDATA%\\MiniOS 目录下。','')+
      row('浏览器组件','Microsoft Edge WebView2','<button class="action" id="licenses">许可声明</button>'));
  }
  pane.innerHTML=html;
  pane.scrollTop=retain?prev:0;
  pane.onclick=async e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.k){const {k,v}=b.dataset;changePref(k,k==='h24'?v==='true':v);return}
    if(b.id==='clearData'){
      b.parentElement.innerHTML='<div><strong>确认清除浏览数据？</strong><p>清除后无法恢复。</p></div><div class="confirm"><button id="cancelClear">取消</button><button class="action danger" id="doClear">确认清除</button></div>';
      layout();
    }
    if(b.id==='cancelClear')settingsPage('globe',true);
    if(b.id==='doClear'){
      clearing=true;
      if(win.browser){closeBrowser();newTab()}
      post('clear');settingsPage('globe',true);
    }
    if(b.id==='licenses'){
      const content=await Promise.all(['LICENSE','NOTICE'].map(x=>fetch('WebView2-'+x+'.txt').then(r=>r.text())));
      if($('#settingsPane')===pane&&$('#licenses')===b){
        pane.innerHTML='<button class="action" id="aboutBack">'+ico('back',15)+' 返回</button><pre></pre>';
        pane.querySelector('pre').textContent=content.join('\n\n');
        $('#aboutBack').onclick=()=>settingsPage('info');
      }
    }
  };
  pane.onchange=e=>{
    const k=e.target.dataset.toggle;
    if(k==='full')post('full');else if(k)changePref(k,e.target.checked);
    if(e.target.id==='engine')changePref('engine',e.target.value);
  };
}
function notesApp(body){
  body.innerHTML='<textarea id="note" spellcheck="false" maxlength="100000" aria-label="便笺内容" placeholder="写点什么…"></textarea><div class="noteStatus"><span id="noteState"></span><span id="count"></span></div>';
  const n=$('#note');n.value=read('note','');
  function status(ok){$('#noteState').textContent=ok?'已保存在本机':'未保存';$('#count').textContent=Array.from(n.value).length+' 字符'}
  n.oninput=()=>status(save('note',n.value));
  status(true);
}
let calcKey=()=>false;
function calcApp(body){
  const keys=['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','退格','='];
  body.innerHTML='<div class="display"><span id="expr"></span><div id="result" aria-live="polite">0</div></div><div class="keys">'+keys.map((k,i)=>'<button data-key="'+k+'" class="'+(i%4===3?'op':i<3?'aux':'')+'" aria-label="'+k+'">'+(k==='退格'?ico('cut',21):k)+'</button>').join('')+'</div>';
  let a=null,op='',entry='0',fresh=true,history='';
  const fmt=x=>Number.isFinite(x)?String(+x.toPrecision(13)):'无法计算';
  function handle(k){
    if(!keys.includes(k))return false;
    if(k==='AC'||entry==='无法计算'){entry='0';op='';a=null;history='';fresh=true}
    if(/^\d$/.test(k)||k==='.'){
      if(fresh){entry='0';fresh=false;if(!op)history=''}
      if(entry.length<15){
        if(k==='.'){if(!entry.includes('.'))entry+='.'}
        else entry=(entry==='0'?'':entry)+k;
      }
    }else if(k==='退格'&&!fresh){entry=entry.slice(0,-1);if(!entry||entry==='-')entry='0'}
    else if(k==='±'&&entry!=='0')entry=fmt(-Number(entry));
    else if(k==='%'){entry=fmt((op==='+'||op==='−'?a:1)*Number(entry)/100);fresh=false}
    else if(['+','−','×','÷','='].includes(k)){
      if(op&&(!fresh||k==='=')){
        const b=Number(entry);history=a+' '+op+' '+b+' =';
        entry=fmt(({'+':a+b,'−':a-b,'×':a*b,'÷':a/b})[op]);
        op='';a=null;
      }
      if(k!=='='&&entry!=='无法计算'){a=Number(entry);op=k;history=entry+' '+op}
      fresh=true;
    }
    $('#expr').textContent=history;
    $('#result').textContent=entry;
    $('#result').style.fontSize=(entry.length>12?23:entry.length>8?29:38)+'px';
    return true;
  }
  body.querySelector('.keys').onclick=e=>handle(e.target.closest('button')?.dataset.key);
  calcKey=k=>handle(({Enter:'=',Backspace:'退格',Delete:'AC','-':'−','*':'×','/':'÷'})[k]||k);
}
