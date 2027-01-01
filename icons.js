'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const glyphs = {
  close:'M6 6l12 12M18 6L6 18', min:'M5 12h14',max:'M5 5h14v14H5z', restore:'M4 8h12v12H4zM8 8V4h12v12h-4',
  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5', small:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  network:'M2 8Q12 0 22 8M5.5 12Q12 6.8 18.5 12M9 16Q12 13.5 15 16M12 19h.01',
  offline:'M2 8q1-.9 2-1.4M9 4.4Q16 3 22 8M5.5 12q1.5-1.2 3-1.6M15 10Q17 10.6 18.5 12M9 16Q12 13.5 15 16M12 19h.01M3 3l18 18',
  back:'M20 12H4m7 7-7-7 7-7',forward:'M4 12h16m-7-7 7 7-7 7', left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  search:'M17.5 10.5a7 7 0 1 0-14 0 7 7 0 0 0 14 0M16 16l5 5', power:'M12 2v9M6 5a9 9 0 1 0 12 0',
  reload:'M20 11a8 8 0 1 0-2 6M15 11h5V6',home:'M3 11l9-8 9 8m-16-2v11h5v-6h4v6h5V9',
  add:'M5 12h14M12 5v14',check:'M4 12l5 5L20 6',star:'M12 2.5l3 6.3 7 .9-5.1 4.9 1.3 7-6.2-3.3-6.2 3.3 1.3-7L2 9.7l7-.9Z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3', info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M12 16v-5h-1M12 7.5h.01',
  clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M12 6.5V12l4 2.5',
  globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M2.5 12h19M12 2.5c-6 4-6 15 0 19 6-4 6-15 0-19Z',
  look:'M12 2.5a9.5 9.5 0 1 0 0 19c4 0-1-6 3-6h2c7 0 6-13-5-13ZM7 11h.2M10 7.5h.2M15 8h.2M17.5 11.5h.2',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon:'M20 15A9 9 0 1 1 9 3a9.2 9.2 0 0 0 11 12Z',monitor:'M3 4h18v13H3zM12 17v3m-4 0h8',
  trash:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7',
  menu:'M4 6h16M4 12h16M4 18h16',cut:'M20 5H9l-7 7 7 7h11zM11 9l6 6m0-6-6 6',
  bookmarks:'M5 4h14M5 10h8M5 16h5M18 12l1 2.5 2.5.5-2 1.8.5 2.7-2-1.4-2.5 1.4.5-2.7-2-1.8 2.8-.5Z',
  folder:'M2 7V5h7l2 2h11v12H2zM2 10h20',down:'M6 9l6 6 6-6', go:'M4 12h15m-6-6 6 6-6 6',
  write:'M15 5l4 4m-15 11 1-5L17 3l4 4L9 19z'
};
function ico(name,size=18,solid=false) {
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(solid?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
}
const mark = '<path fill="currentColor" d="M2 46 20 13q2-4 4.5 0l6 11-12 22q-1 2-4 2H4q-3 0-2-2ZM25 46l17-32q2-4 4.5 0L63 46q1 2-2 2H50q-2 0-3-2l-3-6-3 6q-1 2-3 2H27q-3 0-2-2Z"/>';
function grad(id,a,b,c){
  return '<linearGradient id="'+id+'" x1=".2" y1="0" x2=".75" y2="1"><stop stop-color="'+a+'"/><stop offset=".54" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
}
function tile(id,shape){
  return '<symbol id="app-'+id+'" viewBox="0 0 64 64"><rect x="1.4" y="1.4" width="61.2" height="61.2" rx="15" fill="url(#'+id+')" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>'+shape+'</symbol>';
}
let cog=Array.from({length:10},(_,i)=>'<rect x="27.8" y="7.5" width="8.4" height="14" rx="2.5" transform="rotate('+36*i+' 32 32)"/>').join('');
$('#sprite').innerHTML='<defs>'+
  grad('browser','#65ecff','#1283ff','#143bcd')+grad('glow','#fff','#bcf6ff','#58d2ff')+
  grad('settings','#f6f9ff','#c6d1e1','#8796af')+grad('steel','#6e8099','#465772','#283754')+
  grad('notes','#ffec86','#ffbe23','#f48c17')+grad('paper','#fffffd','#fffdf8','#fff1d8')+
  grad('calc','#6a7c93','#344560','#172138')+grad('start','#6dd6ff','#527bff','#7052ea')+
  grad('calendar','#fff','#fafcff','#dbe5f6')+
  '</defs>'+
  tile('start','<g fill="#fff">'+[0,1,2,3].map(i=>'<rect x="'+(13+i%2*21)+'" y="'+(13+Math.floor(i/2)*21)+'" rx="4.8" width="17" height="17"/>').join('')+'</g>')+
  tile('browser','<circle cx="32" cy="32" r="21.5" fill="#004cce" opacity=".25"/><g fill="none" stroke="url(#glow)" stroke-width="2.4" transform="rotate(20 32 32)"><circle cx="32" cy="32" r="21.5"/><ellipse cx="32" cy="32" rx="10" ry="21.5"/><path d="M11 32h42M14 20q18 7 36 0M14 44q18-7 36 0"/></g><path d="M10 30C-1 47 17 45 35 37s26-21 17-22Q64 17 54 30C35 52-10 57 10 30" fill="#fff"/><circle cx="51" cy="28" r="4.5" fill="#ffe272"/>')+
  tile('settings','<g fill="url(#steel)">'+cog+'<circle cx="32" cy="32" r="20.5"/></g><circle cx="32" cy="32" r="14" fill="#fff"/><circle cx="32" cy="32" r="10.4" fill="url(#browser)"/><circle cx="32" cy="32" r="18.5" fill="none" stroke="#fff" stroke-opacity=".16"/>')+
  tile('notes','<path fill="url(#paper)" d="M2 21h60v26q0 15-15 15H17Q2 62 2 47Z"/><path stroke="#de8f19" stroke-width="2" d="M3 20h58"/><path stroke="#9f8c6f" stroke-opacity=".66" stroke-width="2.6" stroke-linecap="round" d="M13 32h38M13 41h38m-38 9h23"/><path stroke="white" stroke-width="3.2" stroke-linecap="round" d="M16 10h1m9 0h1m9 0h1m9 0h1"/>')+
  tile('calc','<rect fill="#ff9a35" x="34" y="34" width="24" height="24" rx="8"/><path fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" d="M12 19h14m-7-7v14m20-7h14M14 40l10 10m0-10L14 50m26-7h12m-12 6h12"/>')+
  tile('calendar','<path fill="#ff625f" d="M2 20v-3Q2 2 17 2h30q15 0 15 15v3Z"/><path stroke="#fff" stroke-width="3.6" stroke-linecap="round" d="M18 10h28"/>');
function appIcon(id,size=46){
  return '<svg aria-hidden="true" class="appicon" width="'+size+'" height="'+size+'" viewBox="0 0 64 64"><use href="#app-'+id+'"/>'+(id==='calendar'?'<text class="daynum" x="32" y="52" text-anchor="middle" font-size="34" font-weight="600" fill="#243048">'+new Date().getDate()+'</text>':'')+'</svg>';
}
function button(icon,title,attr='',size=17) {
  return '<button class="iconBtn" title="'+title+'" aria-label="'+title+'" '+attr+'>'+ico(icon,size)+'</button>';
}
function esc(s) {
  return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
