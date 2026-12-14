var PAGES=[
 {id:'estrategias',t:'Estratégias',s:'Planos e caminhos para chegar ao resultado.'},
 {id:'melhorias',t:'Melhorias',s:'O que pode ficar melhor, passo a passo.'},
 {id:'gerais',t:'Anotações Gerais',s:'Tudo que não pode ser esquecido.'}
];
function ilha(k,a,b,c){var I=window.Ilha;if(I&&I[k]){try{I[k](a,b,c)}catch(e){}}}
var KEY='anotacoes_v1',data={estrategias:[],melhorias:[],gerais:[]},cur='estrategias',q='';
try{var raw=localStorage.getItem(KEY);if(raw){data=JSON.parse(raw)}}catch(e){}
try{document.documentElement.setAttribute('data-theme',localStorage.getItem('notas_tema2')==='dark'?'dark':'light')}catch(e){}
var PG=['estrategias','melhorias','gerais','p_estrategias','p_melhorias','p_gerais'],del={},dbDoc=null,pushT=null;
try{var dr=localStorage.getItem('anotacoes_del');if(dr)del=JSON.parse(dr)}catch(e){}
function nu(n){if(typeof n.u!=='number')n.u=parseInt(String(n.id).slice(1))||0;return n}
PG.forEach(function(k){data[k]=(data[k]||[]).map(nu)});
var MODES=[{id:'pessoal',t:'Pessoal',pre:'p_'},{id:'trabalho',t:'Trabalho',pre:''}];
var mode=(function(){var m=null;try{m=localStorage.getItem('notas_modo')}catch(e){}
  if(m==='pessoas')m='pessoal';
  if(m==='pessoal'||m==='trabalho')return m;
  return (data.estrategias.length+data.melhorias.length+data.gerais.length)?'trabalho':'pessoal'})();
function modeObj(){return MODES.filter(function(x){return x.id===mode})[0]}
function ck(){return modeObj().pre+cur}
function emptyData(){var o={};PG.forEach(function(k){o[k]=[]});return o}
function setModo(m){
  if(m===mode)return;mode=m;q='';
  try{localStorage.setItem('notas_modo',m)}catch(e){}
  nav();render(true);ilha('toast','user','Modo '+modeObj().t)
}
function canon(o){return JSON.stringify(o,function(k,v){if(v&&typeof v==='object'&&!Array.isArray(v)){return Object.keys(v).sort().reduce(function(a,x){a[x]=v[x];return a},{})}return v})}
function local(){try{localStorage.setItem(KEY,JSON.stringify(data));localStorage.setItem('anotacoes_del',JSON.stringify(del))}catch(e){}}
function setSync(s){var el=document.getElementById('sync');if(el)el.textContent=s;ilha('sync',s)}
var pending=false,lastU=0;
function sendNow(){
  clearTimeout(pushT);pending=false;if(!dbDoc)return;setSync('Sincronizando…');
  lastU=Date.now();
  dbDoc.set({data:data,del:del,u:lastU}).then(function(){if(!pending)setSync('Sincronizado')}).catch(function(e){setSync('Falha: '+((e&&e.message)||'erro desconhecido'))})
}
function push(){if(!dbDoc)return;pending=true;setSync('Sincronizando…');clearTimeout(pushT);pushT=setTimeout(sendNow,700)}
function flush(){if(pending)sendNow()}
window.addEventListener('pagehide',flush);
var lsT=null,rtT=null;function save(){clearTimeout(lsT);lsT=setTimeout(local,350);clearTimeout(rtT);rtT=setTimeout(drawRight,400);push();ilha('saved')}
window.addEventListener('pagehide',function(){clearTimeout(lsT);local()});
document.addEventListener('visibilitychange',function(){if(document.hidden){clearTimeout(lsT);local()}});
function merge(r){
  if(!r)return false;var before=canon([data,del]);
  var rd=r.del||{};Object.keys(rd).forEach(function(id){if(!del[id]||del[id]<rd[id])del[id]=rd[id]});
  PG.forEach(function(k){
    var m={};(data[k]||[]).forEach(function(n){m[n.id]=n});
    ((r.data||{})[k]||[]).forEach(function(n){nu(n);if(!m[n.id]||m[n.id].u<n.u)m[n.id]=n});
    var out=Object.keys(m).map(function(id){return m[id]}).filter(function(n){return !(del[n.id]&&del[n.id]>=n.u)});
    out.sort(function(a,b){return String(b.id).localeCompare(String(a.id))});
    data[k]=out});
  return before!==canon([data,del])}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function isDark(){return document.documentElement.getAttribute('data-theme')==='dark'}
function themeUI(){var d=isDark();document.getElementById('td').className=d?'on':'';document.getElementById('tl').className=d?'':'on';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#000000':'#000000')}
function setTheme(n){var ch=document.documentElement.getAttribute('data-theme')!==n;document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('notas_tema2',n)}catch(e){}themeUI();if(ch)ilha('toast',n==='dark'?'moon':'sun',n==='dark'?'Tema escuro':'Tema claro')}
var ICN={estrategias:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
 melhorias:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 gerais:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
 pessoal:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5"/>',
 trabalho:'<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/>'};
function ico(k){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICN[k]+'</svg>'}
function modesUI(){
  var el=document.getElementById('modes');if(!el)return;
  el.innerHTML=MODES.map(function(m){return '<button type="button" data-m="'+m.id+'" class="'+(m.id===mode?'on':'')+'" aria-pressed="'+(m.id===mode)+'"><span>'+m.t+'</span></button>'}).join('');
  el.querySelectorAll('button').forEach(function(b){b.onclick=function(){setModo(b.getAttribute('data-m'))}})
}
function nav(){
  modesUI();
  var h='';PAGES.forEach(function(p){
    var n=(data[modeObj().pre+p.id]||[]).length;
    h+='<button data-p="'+p.id+'" class="'+(p.id===cur?'on':'')+'">'+'<span>'+(p.id==='gerais'?'Gerais':p.t)+'</span><span class="cnt">'+n+'</span></button>';
  });
  document.getElementById('nav').innerHTML=h;
  document.querySelectorAll('#nav button').forEach(function(b){b.onclick=function(){if(b.getAttribute('data-p')!==cur)go(b.getAttribute('data-p'));else if(isMobile())setMenu(false)}});
}
function go(id){cur=id;q='';nav();render(true);if(isMobile())setMenu(false);var pg=PAGES.filter(function(x){return x.id===id})[0],n=(data[ck()]||[]).length;ilha('toast','layers',pg.t+' \u00b7 '+n+(n===1?' nota':' notas'),{p:0,d:1800})}
var userName='';
function limpaNome(n){return String(n||'').replace(/\s+/g,' ').trim().slice(0,40)}
function primeiroNome(n){n=limpaNome(n).split(' ')[0]||'';return n?n.charAt(0).toUpperCase()+n.slice(1):''}
function periodo(){var h=new Date().getHours();return h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite'}
function podeEditarNome(){return !!(window.NotasAuth&&window.NotasAuth.logged())}
function drawProf(){var n=primeiroNome(userName),a=document.getElementById('av'),p=document.getElementById('pname');if(p)p.textContent=n||'Visitante';if(a)a.textContent=(n||'V').charAt(0).toUpperCase()}
function drawHi(){
  drawProf();
  var el=document.getElementById('hi');if(!el||el.querySelector('input'))return;
  var n=primeiroNome(userName),ed=podeEditarNome();
  el.className='hi'+(ed?' ed':'');el.textContent=periodo();
  if(n){el.appendChild(document.createTextNode(', '));var s=document.createElement('span');s.className='hn';s.textContent=n;el.appendChild(s)}
  else if(ed){var a=document.createElement('span');a.className='ha';a.textContent='adicionar nome';el.appendChild(a)}
  el.title=ed?'Editar nome':'';
  el.onclick=ed?editHi:null
}
function editHi(){
  var el=document.getElementById('hi');if(!el||el.querySelector('input'))return;
  var i=document.createElement('input');i.className='hi-in';i.maxLength=40;i.placeholder='Seu nome';i.value=limpaNome(userName);
  el.onclick=null;el.textContent=periodo()+', ';el.appendChild(i);i.focus();i.select();
  var done=false;
  function fim(salvar){
    if(done)return;done=true;
    var v=limpaNome(i.value);i.onblur=null;i.onkeydown=null;if(i.parentNode)i.parentNode.removeChild(i);
    if(salvar&&v!==limpaNome(userName)){
      userName=v;drawHi();
      window.NotasAuth.setNome(v).catch(function(){})
    }else drawHi()
  }
  i.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();fim(true)}else if(e.key==='Escape'){e.preventDefault();fim(false)}};
  i.onblur=function(){fim(true)}
}
setInterval(drawHi,60000);
var FONTS=[{id:'',t:'Padrão'},{id:'serif',t:'Serifada'},{id:'mono',t:'Mono'},{id:'hand',t:'Manuscrita'}];
function cleanHtml(node){
  var out='';
  Array.prototype.forEach.call(node.childNodes,function(c){
    if(c.nodeType===3){out+=esc(c.nodeValue);return}
    if(c.nodeType!==1)return;
    var t=c.tagName,inner=cleanHtml(c),st=(c.getAttribute('style')||'').toLowerCase();
    if(t==='SCRIPT'||t==='STYLE')return;
    if(t==='B'||t==='STRONG'||(t==='SPAN'&&/font-weight:\s*(bold|[6-9]00)/.test(st)))out+=inner?'<b>'+inner+'</b>':'';
    else if(t==='I'||t==='EM'||(t==='SPAN'&&/font-style:\s*italic/.test(st)))out+=inner?'<i>'+inner+'</i>':'';
    else if(t==='U'||(t==='SPAN'&&/text-decoration[^;]*underline/.test(st)))out+=inner?'<u>'+inner+'</u>':'';
    else if(t==='S'||t==='STRIKE'||t==='DEL'||(t==='SPAN'&&/text-decoration[^;]*line-through/.test(st)))out+=inner?'<s>'+inner+'</s>':'';
    else if(t==='BR')out+='<br>';
    else if(t==='H1')out+='<h1>'+inner+'</h1>';
    else if(t==='H2')out+='<h2>'+inner+'</h2>';
    else if(t==='H3'||t==='H4'||t==='H5'||t==='H6')out+='<h3>'+inner+'</h3>';
    else if(t==='PRE')out+='<pre>'+inner+'</pre>';
    else if(t==='BLOCKQUOTE')out+='<blockquote>'+inner+'</blockquote>';
    else if(t==='UL')out+='<ul'+(c.classList.contains('dash')?' class="dash"':'')+'>'+inner+'</ul>';
    else if(t==='OL')out+='<ol>'+inner+'</ol>';
    else if(t==='LI')out+='<li>'+inner+'</li>';
    else if(t==='DIV'||t==='P')out+=/^<(ul|ol)\b[\s\S]*<\/\1>$/.test(inner)?inner:'<div>'+inner+'</div>';
    else out+=inner;
  });
  return out;
}
function trimEnd(s){return s.replace(/(<div><br><\/div>|<br>)+$/,'')}
function cleanEl(el){return trimEnd(cleanHtml(el))}
function cleanStr(s){return trimEnd(cleanHtml(new DOMParser().parseFromString(String(s||''),'text/html').body))}
function bodyHtml(n){return n.h?cleanStr(n.b):esc(n.b||'').replace(/\n/g,'<br>')}
var plainC={},plainN=0;
function plain(n){
  var k=n.id+'|'+(n.u||0)+'|'+String(n.b||'').length,v=plainC[k];
  if(v!==undefined)return v;
  if(plainN>600){plainC={};plainN=0}
  v=plain0(n);plainC[k]=v;plainN++;return v
}
function plain0(n){return n.h?new DOMParser().parseFromString(String(n.b||'').replace(/<br>|<\/(div|h[1-3]|li|pre|blockquote)>/gi,' '),'text/html').body.textContent:String(n.b||'')}
function getCaret(el){
  var s=window.getSelection();if(!s.rangeCount||!el.contains(s.anchorNode))return null;
  var r=s.getRangeAt(0).cloneRange(),a=r.cloneRange();a.selectNodeContents(el);a.setEnd(r.startContainer,r.startOffset);
  return a.toString().length
}
function setCaret(el,off){
  var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,null),n,left=off,r=document.createRange();
  while((n=w.nextNode())){if(n.nodeValue.length>=left){r.setStart(n,left);r.collapse(true);var s=window.getSelection();s.removeAllRanges();s.addRange(r);return}left-=n.nodeValue.length}
  r.selectNodeContents(el);r.collapse(false);var s2=window.getSelection();s2.removeAllRanges();s2.addRange(r)
}
var PIN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-.8 5.2L17 12v2H7v-2l2.8-2.8L9 4z"/><path d="M12 14v6"/></svg>';
function findNote(id){return (data[ck()]||[]).filter(function(x){return x.id===id})[0]}
var FSTY=[['h1','Título'],['h2','Cabeçalho'],['h3','Subcabeçalho'],['div','Corpo'],['pre','Monoespaçado']];
var IC={ul:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="7" r="1.3" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="5" cy="17" r="1.3" fill="currentColor" stroke="none"/><path d="M10 7h10M10 12h10M10 17h10"/></svg>',
 dash:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3.5 7h3M3.5 12h3M3.5 17h3M10 7h10M10 12h10M10 17h10"/></svg>',
 ol:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 7h10M10 12h10M10 17h10"/><text x="2.5" y="9" font-size="7" fill="currentColor" stroke="none" font-family="system-ui">1</text><text x="2.5" y="14" font-size="7" fill="currentColor" stroke="none" font-family="system-ui">2</text><text x="2.5" y="19" font-size="7" fill="currentColor" stroke="none" font-family="system-ui">3</text></svg>',
 q:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5v14"/><path d="M10 8h10M10 12h10M10 16h6"/></svg>'};
var fmtNote=null,fmtT=0,draft='';
function svg(p,w){return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(w||1.7)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
function selNode(nb){var s=window.getSelection();if(!s.rangeCount||!nb||!nb.contains(s.anchorNode))return null;var n=s.anchorNode;return n.nodeType===3?n.parentNode:n}
function upTo(el,nb,tags){while(el&&el!==nb){if(tags.indexOf(el.tagName)>-1)return el;el=el.parentNode}return null}
function curStyle(nb){var e=upTo(selNode(nb),nb,['H1','H2','H3','PRE']);return e?e.tagName.toLowerCase():'div'}
function closeFmt(){var m=document.querySelector('.fpop');if(m)m.remove();document.querySelectorAll('[data-fmt][aria-expanded]').forEach(function(b){b.setAttribute('aria-expanded','false')});fmtNote=null}
function updFmt(){
  var m=document.querySelector('.fpop');if(!m||!fmtNote)return;
  var nb=document.querySelector('.note[data-nid="'+fmtNote+'"] .nb');if(!nb)return;
  var n=findNote(fmtNote),inn=!!selNode(nb);
  m.querySelectorAll('[data-c]').forEach(function(b){var on=false;try{on=inn&&document.queryCommandState(b.getAttribute('data-c'))}catch(e){}b.classList.toggle('on',!!on)});
  var cs=inn?curStyle(nb):'div';
  m.querySelectorAll('[data-s]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-s')===cs)});
  var sn=selNode(nb),ul=upTo(sn,nb,['UL']),ol=upTo(sn,nb,['OL']),bq=upTo(sn,nb,['BLOCKQUOTE']);
  m.querySelector('[data-l="ul"]').classList.toggle('on',!!ul&&!ul.classList.contains('dash'));
  m.querySelector('[data-l="dash"]').classList.toggle('on',!!ul&&ul.classList.contains('dash'));
  m.querySelector('[data-l="ol"]').classList.toggle('on',!!ol);
  m.querySelector('[data-q]').classList.toggle('on',!!bq);
  m.querySelectorAll('[data-f]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-f')===((n&&n.f)||''))})
}
function fmtDone(nb){nb.dispatchEvent(new Event('input'));updFmt()}
function fmtFocus(nb){
  if(document.activeElement!==nb){nb.focus();if(!selNode(nb))setCaret(nb,nb.textContent.length)}
}
function fmtCmd(nb,c){fmtFocus(nb);document.execCommand(c);fmtDone(nb)}
function fmtStyle(nb,tag){
  fmtFocus(nb);
  if(curStyle(nb)===tag&&tag!=='div')tag='div';
  document.execCommand('formatBlock',false,tag);fmtDone(nb)
}
function fmtList(nb,kind){
  fmtFocus(nb);
  var sn=selNode(nb),ul=upTo(sn,nb,['UL']),ol=upTo(sn,nb,['OL']);
  if(kind==='ol'){document.execCommand('insertOrderedList')}
  else if(ul){
    var isDash=ul.classList.contains('dash');
    if(kind==='dash'&&!isDash)ul.classList.add('dash');
    else if(kind==='ul'&&isDash)ul.classList.remove('dash');
    else document.execCommand('insertUnorderedList')
  }else{
    document.execCommand('insertUnorderedList');
    var u=upTo(selNode(nb),nb,['UL']);if(u){if(kind==='dash')u.classList.add('dash');else u.classList.remove('dash')}
  }
  fmtDone(nb)
}
function fmtQuote(nb){
  fmtFocus(nb);
  var bq=upTo(selNode(nb),nb,['BLOCKQUOTE']);
  if(bq){
    var off=getCaret(nb);
    while(bq.firstChild)bq.parentNode.insertBefore(bq.firstChild,bq);
    bq.remove();if(off!=null)setCaret(nb,off)
  }else document.execCommand('formatBlock',false,'blockquote');
  fmtDone(nb)
}
function openFmt(btn,id){
  closeFmt();
  var note=btn.closest('.note'),nb=note.querySelector('.nb'),n=findNote(id);if(!n)return;
  fmtNote=id;fmtT=Date.now();btn.setAttribute('aria-expanded','true');
  var m=document.createElement('div');m.className='fpop';m.setAttribute('role','dialog');m.setAttribute('aria-label','Formatar texto');
  var h='<div class="fp-seg fp-inl"><button type="button" data-c="bold" title="Negrito" aria-label="Negrito"><b>B</b></button><button type="button" data-c="italic" title="Itálico" aria-label="Itálico"><i>I</i></button><button type="button" data-c="underline" title="Sublinhado" aria-label="Sublinhado"><u>U</u></button><button type="button" data-c="strikeThrough" title="Tachado" aria-label="Tachado"><s>S</s></button></div><div class="fp-sty">';
  FSTY.forEach(function(s){h+='<button type="button" data-s="'+s[0]+'" class="fs s-'+s[0]+'"><span>'+s[1]+'</span></button>'});
  h+='</div><div class="fp-seg fp-lst"><button type="button" data-l="ul" title="Lista com marcadores" aria-label="Lista com marcadores">'+IC.ul+'</button><button type="button" data-l="dash" title="Lista com traço" aria-label="Lista com traço">'+IC.dash+'</button><button type="button" data-l="ol" title="Lista numerada" aria-label="Lista numerada">'+IC.ol+'</button><button type="button" data-q="1" title="Citação" aria-label="Citação">'+IC.q+'</button></div><div class="fp-fnt"><span>Fonte da nota</span><div>';
  FONTS.forEach(function(f){h+='<button type="button" data-f="'+f.id+'" class="'+(f.id?'f-'+f.id:'')+'">'+f.t+'</button>'});
  h+='</div></div>';
  m.innerHTML=h;document.body.appendChild(m);
  m.querySelectorAll('button').forEach(function(b){b.onmousedown=function(e){e.preventDefault()}});
  m.querySelectorAll('[data-c]').forEach(function(b){b.onclick=function(){fmtCmd(nb,b.getAttribute('data-c'))}});
  m.querySelectorAll('[data-s]').forEach(function(b){b.onclick=function(){fmtStyle(nb,b.getAttribute('data-s'))}});
  m.querySelectorAll('[data-l]').forEach(function(b){b.onclick=function(){fmtList(nb,b.getAttribute('data-l'))}});
  m.querySelector('[data-q]').onclick=function(){fmtQuote(nb)};
  m.querySelectorAll('[data-f]').forEach(function(b){b.onclick=function(){
    var f=b.getAttribute('data-f'),nn=findNote(id);if(!nn)return;
    if(f)nn.f=f;else delete nn.f;nn.u=Date.now();save();
    note.className='note'+(nn.p?' pinned':'')+(nn.f?' f-'+nn.f:'');updFmt()}});
  if(document.activeElement!==nb){nb.focus();if(!selNode(nb))setCaret(nb,nb.textContent.length)}
  var r=btn.getBoundingClientRect(),pw=m.offsetWidth,ph=m.offsetHeight,vw=window.innerWidth,vh=window.innerHeight;
  var left=Math.min(Math.max(8,r.right-pw),vw-pw-8),top=r.top-ph-8>=8?r.top-ph-8:(r.bottom+8+ph<=vh-8?r.bottom+8:Math.max(8,vh-ph-8));
  m.style.left=left+'px';m.style.top=top+'px';
  updFmt()
}
document.addEventListener('selectionchange',updFmt);
document.addEventListener('click',function(e){if(!e.target.closest('.fpop,[data-fmt]'))closeFmt()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.querySelector('.fpop')){closeFmt()}});
window.addEventListener('resize',closeFmt);
document.addEventListener('scroll',function(e){if(document.querySelector('.fpop')&&Date.now()-fmtT>400&&!(e.target.closest&&e.target.closest('.fpop')))closeFmt()},true);

var SIC='<svg class="sic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>';
var XIC='<svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m2 2 6 6M8 2 2 8"/></svg>';
var PINS='<svg class="spin" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4h6l-.8 5.2L17 12v2H7v-2l2.8-2.8L9 4z"/><path d="M12 14v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
var MARKS=/[\u0300-\u036f]/g,resSel=-1,resList=[];
var NA=/[^\x00-\x7f]/g;
function normCh(c){var d=c.normalize('NFD').replace(MARKS,'');return (d.length===1?d:c).toLowerCase().slice(0,1)||c}
function norm(s){return String(s||'').replace(NA,normCh).toLowerCase()}
function terms(qs){return norm(qs).split(/\s+/).filter(Boolean)}
function allNotes(){
  var out=[];
  MODES.forEach(function(m){PAGES.forEach(function(pg){
    (data[m.pre+pg.id]||[]).forEach(function(n){
      out.push({m:m.id,mt:m.t,pg:pg.id,pt:pg.t,id:n.id,t:n.t||'',n:n,p:!!n.p,u:n.u||0})})})});
  return out
}
function searchAll(qs){
  var T=terms(qs);if(!T.length)return [];
  var out=[];
  allNotes().forEach(function(r){
    var b=plain(r.n).replace(/\s+/g,' ').trim(),nt=norm(r.t),nb=norm(b),score=0,ok=true;
    T.forEach(function(w){var it=nt.indexOf(w),ib=nb.indexOf(w);if(it<0&&ib<0){ok=false;return}score+=(it===0?6:it>0?4:0)+(ib>=0?1:0)});
    if(ok){r.b=b;r.score=score+(r.p?1:0);out.push(r)}
  });
  out.sort(function(a,b){return b.score-a.score||b.u-a.u});
  return out.slice(0,30)
}
function pinnedAll(){
  return allNotes().filter(function(r){return r.p}).map(function(r){r.b=plain(r.n).replace(/\s+/g,' ').trim();return r}).sort(function(a,b){return b.u-a.u}).slice(0,5)
}
function hl(text,T){
  var nt=norm(text),r=[];
  T.forEach(function(w){var i=0;while((i=nt.indexOf(w,i))>-1){r.push([i,i+w.length]);i+=w.length}});
  if(!r.length)return esc(text);
  r.sort(function(a,b){return a[0]-b[0]});var mg=[r[0]];
  for(var k=1;k<r.length;k++){var l=mg[mg.length-1];if(r[k][0]<=l[1])l[1]=Math.max(l[1],r[k][1]);else mg.push(r[k])}
  var o='',p=0;mg.forEach(function(x){o+=esc(text.slice(p,x[0]))+'<mark>'+esc(text.slice(x[0],x[1]))+'</mark>';p=x[1]});
  return o+esc(text.slice(p))
}
function snip(b,T){
  var nb=norm(b),pos=-1;T.forEach(function(w){var i=nb.indexOf(w);if(i>-1&&(pos<0||i<pos))pos=i});
  if(pos<0)return b.slice(0,90);
  var s=Math.max(0,pos-24),e=Math.min(b.length,s+96);
  return (s>0?'…':'')+b.slice(s,e)+(e<b.length?'…':'')
}
function closeRes(){var b=document.getElementById('sres'),i=document.getElementById('q');if(b)b.classList.remove('open');if(i)i.setAttribute('aria-expanded','false')}
function drawRes(){
  var box=document.getElementById('sres'),inp=document.getElementById('q'),clr=document.getElementById('sclr');if(!box||!inp)return;
  var has=q.trim().length>0,T=terms(q),items,label='',h='';
  if(clr)clr.hidden=!q;
  if(has){items=searchAll(q);label=items.length?items.length+(items.length===1?' resultado':' resultados'):''}
  else{items=pinnedAll();label=items.length?'Fixadas':''}
  resList=items;resSel=has&&items.length?0:-1;
  if(document.activeElement!==inp||(!has&&!items.length)){closeRes();return}
  if(label)h+='<div class="srl">'+label+'</div>';
  if(has&&!items.length)h+='<div class="sre">Nenhum resultado para “'+esc(q.trim())+'”</div>';
  items.forEach(function(r,i){
    var tt=r.t?hl(r.t,T):'<span class="sr-0">Sem título</span>';
    var bb=r.b?(has?hl(snip(r.b,T),T):esc(r.b.slice(0,90))):'';
    h+='<button type="button" class="sr'+(i===resSel?' on':'')+'" role="option" id="sr'+i+'" data-i="'+i+'" aria-selected="'+(i===resSel)+'"><span class="sr-t">'+(r.p?PINS:'')+'<span class="sr-tt">'+tt+'</span></span><span class="sr-m">'+r.mt+' · '+r.pt+'</span>'+(bb?'<span class="sr-b">'+bb+'</span>':'')+'</button>';
  });
  box.innerHTML=h;box.classList.add('open');inp.setAttribute('aria-expanded','true');
  inp.setAttribute('aria-activedescendant',resSel>=0?'sr'+resSel:'');
  box.querySelectorAll('.sr').forEach(function(b){
    b.onmousedown=function(e){e.preventDefault()};
    b.onmousemove=function(){var i=+b.getAttribute('data-i');if(i!==resSel)selRes(i,false)};
    b.onclick=function(){openRes(+b.getAttribute('data-i'))}})
}
function selRes(i,scroll){
  var box=document.getElementById('sres'),inp=document.getElementById('q');if(!box||!resList.length)return;
  resSel=(i+resList.length)%resList.length;
  box.querySelectorAll('.sr').forEach(function(b,k){var on=k===resSel;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
  inp.setAttribute('aria-activedescendant','sr'+resSel);
  var el=document.getElementById('sr'+resSel);if(el&&scroll)el.scrollIntoView({block:'nearest'})
}
function openRes(i){var r=resList[i];if(r)goNote(r.m,r.pg,r.id)}
function goNote(m,pg,id){
  var changed=(m!==mode)||(pg!==cur);
  mode=m;cur=pg;q='';
  try{localStorage.setItem('notas_modo',m)}catch(e){}
  nav();render(changed);
  var el=document.querySelector('[data-nid="'+id+'"]');
  if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.add('flash');setTimeout(function(){el.classList.remove('flash')},1900)}
}
function setupSearch(){
  var inp=document.getElementById('q'),clr=document.getElementById('sclr');if(!inp)return;
  var sT=0;inp.oninput=function(){q=inp.value;if(clr)clr.hidden=!q;clearTimeout(sT);sT=setTimeout(drawRes,90)};
  inp.onfocus=function(){drawRes()};
  inp.onkeydown=function(e){
    if(e.key==='ArrowDown'){e.preventDefault();if(!resList.length)drawRes();else selRes(resSel+1,true)}
    else if(e.key==='ArrowUp'){e.preventDefault();if(resList.length)selRes(resSel-1,true)}
    else if(e.key==='Enter'){if(resSel>=0){e.preventDefault();openRes(resSel)}}
    else if(e.key==='Escape'){e.preventDefault();if(q){q='';inp.value='';drawRes()}else{closeRes();inp.blur()}}
  };
  if(clr){clr.onmousedown=function(e){e.preventDefault()};clr.onclick=function(){q='';inp.value='';inp.focus();drawRes()}}
}
document.addEventListener('click',function(e){if(!e.target.closest('.sbox'))closeRes()});
document.addEventListener('keydown',function(e){
  var a=document.activeElement,typing=a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable);
  if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!typing&&!e.metaKey&&!e.ctrlKey)){
    var i=document.getElementById('q');if(i){e.preventDefault();i.focus();i.select()}}
});
function render(anim){
  var p=PAGES.filter(function(x){return x.id===cur})[0],list=data[ck()]||[];
  var f=list.filter(function(n){return n.p}).concat(list.filter(function(n){return !n.p}));
  var h='<div class="page'+(anim?' in':'')+'"><div class="top"><button type="button" class="circ" id="foc" title="Expandir ou recolher painéis" aria-label="Expandir ou recolher painéis">'+svg('<path d="M5 5l5 5M5 5v4M5 5h4M19 19l-5-5M19 19v-4M19 19h-4"/>')+'</button><span class="circ logo" aria-hidden="true">'+svg('<path d="M6 7h12M6 12h12M6 17h7"/>',2.6)+'</span>'+
   '<div class="sbox">'+SIC+'<input class="search" id="q" type="text" placeholder="Buscar nas notas" value="'+esc(q)+'" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="sres" aria-autocomplete="list" aria-label="Buscar nas notas"><button type="button" class="sclr" id="sclr" aria-label="Limpar busca"'+(q?'':' hidden')+'>'+XIC+'</button><div class="sres" id="sres" role="listbox"></div></div>'+
   '<button type="button" class="circ" id="gear" title="Alternar tema claro ou escuro" aria-label="Alternar tema claro ou escuro">'+svg('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v2M12 19.5v2M2.500 12h2M19.500 12h2M5.3 5.300l1.4 1.400M17.3 17.3l1.4 1.400M5.300 18.700l1.4-1.400M17.300 6.700l1.400-1.400"/>')+'</button></div>'+
   '<div class="compose"><span class="mav">'+esc((primeiroNome(userName)||'V').charAt(0))+'</span><div class="cmain"><div class="cbox">'+svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/>')+'<input id="compose" type="text" maxlength="120" placeholder="O que precisa anotar?" aria-label="Título da nova nota" value="'+esc(draft)+'" autocomplete="off"><button type="button" id="add" title="Nova nota" aria-label="Nova nota">'+svg('<path d="M12 5v14M5 12h14"/>',2.2)+'</button></div>'+
   '<div class="qa"><button type="button" data-qa="gpt" title="ChatGPT ao lado" aria-label="ChatGPT ao lado">'+svg('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>')+'</button><button type="button" data-qa="bell" title="Lembrete do dia" aria-label="Lembrete do dia">'+svg('<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>')+'</button><button type="button" data-qa="mus" title="Música ambiente" aria-label="Música ambiente" data-mus="1">'+svg('<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>')+'</button></div></div></div>'+
   '<div class="head"><div><h1>'+p.t+'</h1><div class="sub">'+p.s+'</div></div><div class="modes" id="modes" role="group" aria-label="Modo"></div></div><div class="grid">';
  if(!f.length)h+='<div class="empty">'+'Nenhuma nota ainda.'+'</div>';
  f.forEach(function(n){
    h+='<div class="note'+(n.p?' pinned':'')+(n.f?' f-'+n.f:'')+'" data-nid="'+n.id+'">'+
    '<button type="button" class="pinb'+(n.p?' on':'')+'" data-pin="'+n.id+'" aria-pressed="'+(n.p?'true':'false')+'" title="'+(n.p?'Desafixar':'Fixar nota')+'" aria-label="'+(n.p?'Desafixar nota':'Fixar nota')+'">'+PIN+'</button>'+
    '<span class="nic">'+ico(cur)+'</span><input data-id="'+n.id+'" data-k="t" placeholder="Título" value="'+esc(n.t)+'">'+
    '<span class="nd">'+n.d+'</span>'+
    '<div class="nb" contenteditable="true" role="textbox" aria-multiline="true" data-id="'+n.id+'" data-k="b" data-ph="Escreva aqui">'+bodyHtml(n)+'</div>'+
    '<div class="row"><span class="fmt"><button type="button" class="fbtn" data-fmt="'+n.id+'" title="Formatar texto" aria-label="Formatar texto" aria-haspopup="dialog" aria-expanded="false">Aa</button></span><button class="del" data-del="'+n.id+'">Excluir</button></div></div>';
  });
  document.getElementById('main').innerHTML=h+'</div></div>';
  drawHi();
  modesUI();drawRight();
  var cp=document.getElementById('compose');
  cp.oninput=function(){draft=cp.value};
  cp.onkeydown=function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.getElementById('add').click()}};
  document.getElementById('add').onclick=function(){
    var nid='n'+Date.now(),tt=draft.trim();draft='';
    data[ck()].unshift({id:nid,u:Date.now(),t:tt,b:'',h:1,d:new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})});
    save();nav();render(false);var i=document.querySelector(tt?'.nb[data-id="'+nid+'"]':'input[data-id="'+nid+'"]');if(i)i.focus();ilha('toast','plus','Nova nota \u00b7 '+p.t)};
  document.getElementById('foc').onclick=function(e){e.stopPropagation();togglePaineis()};
  document.getElementById('gear').onclick=function(){setTheme(isDark()?'light':'dark')};
  document.querySelectorAll('[data-qa]').forEach(function(b){b.onclick=function(e){e.stopPropagation();var k=b.getAttribute('data-qa');
    if(k==='mus'){if(window.Musica)window.Musica.toggle();return}
    if(k==='bell'&&(isMobile()||document.documentElement.classList.contains('focus'))){document.documentElement.classList.remove('focus');if(isMobile())setMenu(true)}
    document.getElementById(k).click()}});
  setupSearch();
  document.querySelectorAll('[data-k]').forEach(function(el){el.oninput=function(){
    var n=findNote(el.getAttribute('data-id'));if(!n)return;
    if(el.isContentEditable){if(el.innerHTML==='<br>')el.innerHTML='';n.b=cleanEl(el);n.h=1}
    else n[el.getAttribute('data-k')]=el.value;
    n.u=Date.now();save()}});
  document.querySelectorAll('.nb').forEach(function(el){
    el.onpaste=function(e){e.preventDefault();var t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)};
    el.ondrop=function(e){e.preventDefault()}});
  document.querySelectorAll('[data-fmt],[data-pin]').forEach(function(b){b.onmousedown=function(e){e.preventDefault()}});
  document.querySelectorAll('[data-pin]').forEach(function(b){b.onclick=function(){
    var n=findNote(b.getAttribute('data-pin'));if(!n)return;
    if(n.p)delete n.p;else n.p=1;n.u=Date.now();save();nav();render(false);ilha('toast','pin',n.p?'Nota fixada':'Fixa\u00e7\u00e3o removida')}});
  document.querySelectorAll('[data-fmt]').forEach(function(b){b.onclick=function(e){e.stopPropagation();
    if(b.getAttribute('aria-expanded')==='true'){closeFmt();return}
    openFmt(b,b.getAttribute('data-fmt'))}});
  document.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){
    var id=b.getAttribute('data-del'),k=ck(),note=findNote(id);
    data[k]=data[k].filter(function(x){return x.id!==id});del[id]=Date.now();save();nav();render(false);
    ilha('toast','trash','Nota exclu\u00edda',{label:'Desfazer',fn:function(){
      if(!note)return;delete del[id];note.u=Date.now();data[k].push(note);
      data[k].sort(function(a,b){return String(b.id).localeCompare(String(a.id))});
      save();nav();render(false);ilha('toast','check','Nota restaurada',{d:1800})}})}});
}
document.getElementById('tl').onclick=function(){setTheme('light')};
document.getElementById('td').onclick=function(){setTheme('dark')};
var FR=['Cada ligação feita hoje é um passo a mais do que ontem.','Constância vence talento quando o talento não aparece todo dia.','Quem acompanha o cliente até o fim é quem fecha o negócio.','Faça o simples bem feito, todos os dias.','Um não de hoje pode virar o sim de amanhã.','Você não precisa estar motivado para começar. Começar traz a motivação.','Foco no próximo contato. O resto se resolve depois.','Pequenos avanços diários constroem grandes resultados.','Disciplina é fazer o que precisa ser feito, mesmo sem vontade.','Seja a pessoa que responde, retorna e resolve.','O resultado é consequência do processo. Cuide do processo.','Cada cliente que entra na loja começou com uma boa conversa.','Persistência educada abre portas que pressa fecha.','Hoje é um bom dia para melhorar 1% em alguma coisa.','Ouça mais do que fala. O cliente mostra o caminho.','Energia boa no primeiro contato muda toda a conversa.','Não compare seu começo com o meio de ninguém.','Organização hoje é tempo ganho amanhã.','Faça a próxima coisa certa e depois a seguinte.','Ambição sem ação é só desejo. Dê o primeiro passo agora.','Prepare-se bem: sorte favorece quem chega pronto.','Aprender com o erro é melhor do que evitar tentar.','Seu ritmo constante vale mais que um grande esforço isolado.','Trate cada pessoa como a oportunidade mais importante do dia.','O que você repete todo dia vira quem você é.','Clareza de meta torna qualquer dia mais leve.','Termine o que começou. Isso já te coloca à frente.','Confiança se constrói em pequenas promessas cumpridas.','Respire, priorize e execute. Um item por vez.','Você já superou dias difíceis. Hoje não será diferente.'];
function dayN(){var d=new Date();return Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(2024,0,1))/864e5)}
var fi=dayN()%FR.length;
function todayKey(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function seen(){try{return localStorage.getItem('notas_lembrete')===todayKey()}catch(e){return false}}
function drawPop(){document.getElementById('pop').innerHTML='<div class="pl">Lembrete do dia</div><div class="pd">'+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'</div><p class="pq">'+FR[fi]+'</p><button class="pn" id="pn">Outra frase</button>';document.getElementById('pn').onclick=function(){fi=(fi+1)%FR.length;drawPop()}}
document.getElementById('dot').style.display=seen()?'none':'block';
document.getElementById('bell').onclick=function(){var p=document.getElementById('pop');if(p.classList.contains('open')){p.classList.remove('open');return}drawPop();p.classList.add('open');document.getElementById('dot').style.display='none';try{localStorage.setItem('notas_lembrete',todayKey())}catch(e){}};
function drawQuote(){
  var el=document.getElementById('rq');if(!el)return;
  el.innerHTML='<h2>Lembrete do dia</h2><p class="rd">'+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'</p><p class="rf">'+FR[fi]+'</p><button type="button" class="wbtn" id="rqn">'+svg('<path d="M20 11a8 8 0 1 0-2 6M20 5v6h-6"/>',2.2)+'Outra frase</button>';
  document.getElementById('rqn').onclick=function(){fi=(fi+1)%FR.length;drawQuote()}
}
function drawRight(){
  var el=document.getElementById('trend');if(!el||!FR)return;
  var all=allNotes();
  document.getElementById('ct').textContent=all.length;
  document.getElementById('cp').textContent=all.filter(function(r){return r.p}).length;
  var l=all.sort(function(a,b){return b.u-a.u}).slice(0,8);
  el.innerHTML=l.length?l.map(function(r,i){var t=r.t||plain(r.n).trim().slice(0,40)||'Sem título';return '<button type="button" class="tr" data-i="'+i+'"><small>'+r.mt+' · '+r.pt+'</small><b>'+esc(t)+'</b><small>'+esc(r.n.d||'')+'</small><i aria-hidden="true">···</i></button>'}).join(''):'<p class="rd">Suas notas aparecem aqui.</p>';
  el.querySelectorAll('.tr').forEach(function(b){b.onclick=function(){var r=l[+b.getAttribute('data-i')];goNote(r.m,r.pg,r.id)}})
}
document.getElementById('meta').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
document.getElementById('edit').onclick=function(e){e.stopPropagation();
  if(podeEditarNome())editHi();
  else if(window.NotasAuth)window.NotasAuth.show();
  else ilha('toast','user','Entre na conta para editar o nome')
};
var gptWin=null;
document.getElementById('gpt').onclick=function(){
  var url='https://chatgpt.com/';
  if(matchMedia('(max-width:760px)').matches||matchMedia('(pointer:coarse)').matches){window.open(url,'_blank','noopener');return}
  var W=460,H=screen.availHeight||800,L=(screen.availLeft||0)+(screen.availWidth||1200)-W,T=screen.availTop||0;
  var w=window.open(url,'chatgpt_notas','popup=yes,width='+W+',height='+H+',left='+L+',top='+T+',resizable=yes,scrollbars=yes');
  if(!w){window.open(url,'_blank','noopener');return}
  try{w.opener=null}catch(e){}
  gptWin=w;try{w.focus()}catch(e){}
};
document.addEventListener('click',function(e){if(!e.target.closest('#pop,#bell'))document.getElementById('pop').classList.remove('open')});
function isMobile(){return matchMedia('(max-width:999px)').matches}
function togglePaineis(){if(isMobile())setMenu(true);else document.documentElement.classList.toggle('focus')}
document.getElementById('wpill').onclick=togglePaineis;
function setMenu(open){if(isMobile()){if(window.Janelas)window.Janelas.ir(open?'side':'main');return}document.documentElement.classList.toggle('hide-side',!open);try{localStorage.setItem('notas_menu',open?'1':'0')}catch(e){}}
try{if(localStorage.getItem('notas_menu')==='0')document.documentElement.classList.add('hide-side')}catch(e){}
document.getElementById('hide').onclick=function(){setMenu(false)};
document.getElementById('menuBtn').onclick=function(){setMenu(true)};
document.getElementById('scrim').onclick=function(){setMenu(false)};
nav();render(true);drawQuote();themeUI();
function markSeen(){var d=document.getElementById('dot');if(d)d.style.display='none';try{localStorage.setItem('notas_lembrete',todayKey())}catch(e){}}
window.NotasSeen=markSeen;
window.NotasInfo=function(){
  var pg=PAGES.filter(function(x){return x.id===cur})[0],l=data[ck()]||[],tot=0,a=document.activeElement,w=0;
  PG.forEach(function(k){tot+=(data[k]||[]).length});
  if(a&&a.classList&&a.classList.contains('nb')){var t=(a.textContent||'').trim();w=t?t.split(/\s+/).length:0}
  return{page:pg.t,count:l.length,pinned:l.filter(function(n){return n.p}).length,total:tot,mode:modeObj().t,name:primeiroNome(userName),saudacao:periodo(),frase:FR[fi],sync:(document.getElementById('sync')||{}).textContent||'',words:w,seen:seen(),logged:podeEditarNome()}
};
(function(){
  var cfg=window.NOTAS_CONFIG||{};
  if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase){setSync('Salvo neste aparelho');return}
  var sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY),uid=null,poll=null,rt=null;
  var ov=document.getElementById('login'),msg=document.getElementById('lmsg'),out=document.getElementById('out');
  function tr(m){m=String(m||'');
    if(/Invalid login/i.test(m))return 'E-mail ou senha incorretos.';
    if(/at least/i.test(m))return 'A senha precisa ter ao menos 6 caracteres.';
    if(/already/i.test(m))return 'Este e-mail j\u00e1 tem conta. Use Entrar.';
    if(/not confirmed/i.test(m))return 'Confirme seu e-mail antes de entrar.';
    if(/valid email|invalid/i.test(m))return 'Digite um e-mail v\u00e1lido.';
    return m||'Algo deu errado. Tente de novo.'}
  function say(t,k){msg.textContent=t||'';msg.className='lmsg'+(k?' '+k:'')}
  var mode='in',go=document.getElementById('lin'),tin=document.getElementById('ltin'),tup=document.getElementById('ltup'),pw=document.getElementById('lpass'),nome_=document.getElementById('lnome'),nomef=document.getElementById('lnamef'),eye=document.getElementById('leye');
  function setMode(m){
    mode=m;var up=m==='up';
    tin.classList.toggle('on',!up);tup.classList.toggle('on',up);
    tin.setAttribute('aria-selected',String(!up));tup.setAttribute('aria-selected',String(up));
    document.getElementById('lt').textContent=up?'Criar sua conta':'Bem-vindo de volta';
    document.getElementById('ls').textContent=up?'Leva poucos segundos. Suas notas passam a ficar em todos os seus aparelhos.':'Entre para manter suas notas sincronizadas entre celular e computador.';
    go.textContent=up?'Criar conta':'Entrar';
    nomef.classList.toggle('hid',!up);
    pw.setAttribute('autocomplete',up?'new-password':'current-password');
    say('')
  }
  function busy(b,t){go.disabled=b;go.textContent=b?t:(mode==='up'?'Criar conta':'Entrar')}
  function showLogin(m){setMode('in');busy(false);ov.classList.add('open');say(m||'')}
  function hideLogin(){ov.classList.remove('open');pw.value='';nome_.value='';pw.type='password';busy(false)}
  function redraw(){
    var a=document.activeElement,keep=null,g=document.querySelector('.grid'),gs=g?g.scrollTop:0;
    if(a&&a.closest&&(a.closest('.note')||a.id==='q'||a.id==='compose')){
      keep={sel:(a.id==='q'||a.id==='compose')?'#'+a.id:'[data-id="'+a.getAttribute('data-id')+'"][data-k="'+a.getAttribute('data-k')+'"]',s:a.selectionStart,e:a.selectionEnd,st:a.scrollTop,c:a.isContentEditable?getCaret(a):null}
    }
    nav();render(false);
    g=document.querySelector('.grid');if(g)g.scrollTop=gs;
    if(keep){var el=document.querySelector(keep.sel);if(el){el.focus();if(el.isContentEditable){if(keep.c!=null)setCaret(el,keep.c)}else{try{el.setSelectionRange(keep.s,keep.e)}catch(x){}}el.scrollTop=keep.st}}
  }
  function applyRemote(r){
    if(merge(r)){local();redraw()}
    var same=r&&canon(r.data)===canon(data)&&canon(r.del||{})===canon(del);
    if(!same)push();else setSync('Sincronizado')
  }
  var lastPull=0;
  function pull(force){
    if(!uid)return;
    var now=Date.now();if(force!==true&&now-lastPull<2000)return;lastPull=now;
    sb.from('notas').select('conteudo').eq('user_id',uid).maybeSingle().then(function(res){
      if(res.error){setSync('Falha ao ler: '+(res.error.message||'erro'));return}
      applyRemote(res.data?res.data.conteudo:null)
    },function(){setSync('Sem conex\u00e3o. Salvo neste aparelho')})
  }
  function unlisten(){if(rt){try{sb.removeChannel(rt)}catch(e){}rt=null}}
  function listen(){
    unlisten();
    try{
      rt=sb.channel('notas-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'notas',filter:'user_id=eq.'+uid},function(p){
        var r=p&&p.new&&p.new.conteudo;if(r&&r.u&&r.u===lastU)return;if(r)applyRemote(r)
      }).subscribe()
    }catch(e){rt=null}
  }
  function start(session){
    uid=session.user.id;userName=(session.user.user_metadata||{}).nome||'';drawHi();ilha('greet');
    dbDoc={set:function(o){return sb.from('notas').upsert({user_id:uid,conteudo:o,updated_at:new Date().toISOString()}).then(function(r){if(r.error)throw r.error})}};
    hideLogin();out.classList.add('on');window.NotasConta={sb:sb,uid:uid};window.dispatchEvent(new Event('notas:conta'));setSync('Sincronizando\u2026');pull(true);
    clearInterval(poll);poll=setInterval(function(){if(!document.hidden)pull()},30000);listen()
  }
  function stop(){window.NotasConta={sb:sb,uid:null};window.dispatchEvent(new Event('notas:conta'));unlisten();uid=null;userName='';drawHi();dbDoc=null;clearInterval(poll);out.classList.remove('on');setSync('Salvo neste aparelho')}
  window.NotasAuth={show:function(){showLogin('')},logged:function(){return !!uid},setNome:function(n){return sb.auth.updateUser({data:{nome:n}}).then(function(r){if(r.error)throw r.error})}};
  function creds(){return{email:document.getElementById('lemail').value.trim(),password:pw.value}}
  function entrar(){
    var c=creds();if(!c.email||!c.password){say('Preencha e-mail e senha.');return}
    say('');busy(true,'Entrando\u2026');
    sb.auth.signInWithPassword(c).then(function(r){if(r.error){busy(false);say(tr(r.error.message))}},function(){busy(false);say('Sem conex\u00e3o. Tente de novo.')})
  }
  function criar(){
    var nome=limpaNome(nome_.value),c=creds();
    if(!nome){say('Digite seu nome.');nome_.focus();return}
    if(!c.email||!c.password){say('Preencha e-mail e senha.');return}
    say('');busy(true,'Criando conta\u2026');
    sb.auth.signUp({email:c.email,password:c.password,options:{data:{nome:nome}}}).then(function(r){
      busy(false);
      if(r.error){say(tr(r.error.message));return}
      if(!r.data||!r.data.session){setMode('in');say('Conta criada! Confirme pelo e-mail enviado e depois toque em Entrar.','ok')}
    },function(){busy(false);say('Sem conex\u00e3o. Tente de novo.')})
  }
  go.onclick=function(){mode==='up'?criar():entrar()};
  tin.onclick=function(){setMode('in')};
  tup.onclick=function(){setMode('up')};
  nome_.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();document.getElementById('lemail').focus()}};
  document.getElementById('lemail').onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();pw.focus()}};
  pw.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();go.click()}};
  eye.onclick=function(){var s=pw.type==='password';pw.type=s?'text':'password';eye.setAttribute('aria-label',s?'Ocultar senha':'Mostrar senha');eye.style.color=s?'var(--ink)':''};
  document.getElementById('lskip').onclick=hideLogin;
  out.onclick=function(){
    sb.auth.signOut().then(function(){
      stop();data=emptyData();del={};local();nav();render(false);showLogin('')
    })
  };
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush();else pull()});
  window.addEventListener('focus',function(){pull()});
  window.addEventListener('online',function(){pull(true);flush()});
  sb.auth.onAuthStateChange(function(ev,session){
    setTimeout(function(){
      if(session&&session.user){if(uid!==session.user.id)start(session)}
      else if(ev==='INITIAL_SESSION'){showLogin('')}
      else if(ev==='SIGNED_OUT'){stop()}
    },0)
  })
})();

(function(){
  var dip=null,bt=document.getElementById('install');
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dip=e;bt.classList.add('on')});
  bt.onclick=function(){if(!dip)return;dip.prompt();dip.userChoice.then(function(){dip=null;bt.classList.remove('on')})};
  window.addEventListener('appinstalled',function(){dip=null;bt.classList.remove('on')});
  if('serviceWorker' in navigator)window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
})();
