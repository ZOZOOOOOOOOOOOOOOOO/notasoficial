var PAGES=[
 {id:'estrategias',t:'Estratégias',s:'Planos e caminhos para chegar ao resultado.'},
 {id:'melhorias',t:'Melhorias',s:'O que pode ficar melhor, passo a passo.'},
 {id:'gerais',t:'Anotações Gerais',s:'Tudo que não pode ser esquecido.'}
];
var KEY='anotacoes_v1',data={estrategias:[],melhorias:[],gerais:[]},cur='estrategias',q='';
try{var raw=localStorage.getItem(KEY);if(raw){data=JSON.parse(raw)}}catch(e){}
try{var th=localStorage.getItem('anotacoes_tema');if(th)document.documentElement.setAttribute('data-theme',th)}catch(e){}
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
  nav();render(true)
}
function canon(o){return JSON.stringify(o,function(k,v){if(v&&typeof v==='object'&&!Array.isArray(v)){return Object.keys(v).sort().reduce(function(a,x){a[x]=v[x];return a},{})}return v})}
function local(){try{localStorage.setItem(KEY,JSON.stringify(data));localStorage.setItem('anotacoes_del',JSON.stringify(del))}catch(e){}}
function setSync(s){var el=document.getElementById('sync');if(el)el.textContent=s}
var pending=false;
function sendNow(){
  clearTimeout(pushT);pending=false;if(!dbDoc)return;setSync('Sincronizando…');
  dbDoc.set({data:data,del:del,u:Date.now()}).then(function(){if(!pending)setSync('Sincronizado')}).catch(function(e){setSync('Falha: '+((e&&e.message)||'erro desconhecido'))})
}
function push(){if(!dbDoc)return;pending=true;setSync('Sincronizando…');clearTimeout(pushT);pushT=setTimeout(sendNow,250)}
function flush(){if(pending)sendNow()}
window.addEventListener('pagehide',flush);
function save(){local();push()}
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
function isDark(){var a=document.documentElement.getAttribute('data-theme');return a?a==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
function themeUI(){var d=isDark();document.getElementById('td').className=d?'on':'';document.getElementById('tl').className=d?'':'on'}
function setTheme(n){document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('anotacoes_tema',n)}catch(e){}themeUI()}
function modesUI(){
  var el=document.getElementById('modes');if(!el)return;
  el.innerHTML=MODES.map(function(m){return '<button type="button" data-m="'+m.id+'" class="'+(m.id===mode?'on':'')+'" aria-pressed="'+(m.id===mode)+'">'+m.t+'</button>'}).join('');
  el.querySelectorAll('button').forEach(function(b){b.onclick=function(){setModo(b.getAttribute('data-m'))}})
}
function nav(){
  modesUI();
  var h='';PAGES.forEach(function(p){
    h+='<button data-p="'+p.id+'" class="'+(p.id===cur?'on':'')+'">'+p.t+'</button>';
  });
  document.getElementById('nav').innerHTML=h;
  document.querySelectorAll('#nav button').forEach(function(b){b.onclick=function(){if(b.getAttribute('data-p')!==cur)go(b.getAttribute('data-p'));else if(isMobile())setMenu(false)}});
}
function go(id){cur=id;q='';nav();render(true);if(isMobile())setMenu(false)}
var userName='';
function limpaNome(n){return String(n||'').replace(/\s+/g,' ').trim().slice(0,40)}
function primeiroNome(n){n=limpaNome(n).split(' ')[0]||'';return n?n.charAt(0).toUpperCase()+n.slice(1):''}
function periodo(){var h=new Date().getHours();return h>=5&&h<12?'Bom dia':h>=12&&h<18?'Boa tarde':'Boa noite'}
function podeEditarNome(){return !!(window.NotasAuth&&window.NotasAuth.logged())}
function drawHi(){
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
    if(c.nodeType===3){out+=esc(c.nodeValue)}
    else if(c.nodeType===1){
      var t=c.tagName,inner=cleanHtml(c);
      if(t==='B'||t==='STRONG'){out+=inner?'<b>'+inner+'</b>':''}
      else if(t==='BR'){out+='<br>'}
      else if(t==='DIV'||t==='P'){out+=(out&&!/<br>$/.test(out)?'<br>':'')+inner}
      else if(t==='SPAN'&&/font-weight:\s*(bold|[6-9]00)/i.test(c.getAttribute('style')||'')){out+=inner?'<b>'+inner+'</b>':''}
      else if(t==='SCRIPT'||t==='STYLE'){}
      else{out+=inner}
    }
  });
  return out;
}
function cleanEl(el){return cleanHtml(el).replace(/(<br>)+$/,'').replace(/<b><\/b>/g,'')}
function cleanStr(s){return cleanHtml(new DOMParser().parseFromString(String(s||''),'text/html').body).replace(/(<br>)+$/,'')}
function bodyHtml(n){return n.h?cleanStr(n.b):esc(n.b||'').replace(/\n/g,'<br>')}
function plain(n){return n.h?new DOMParser().parseFromString(String(n.b||''),'text/html').body.textContent:String(n.b||'')}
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
function closeFontMenu(){var m=document.querySelector('.fmenu');if(m)m.remove()}
function updBold(){
  var a=document.activeElement;
  document.querySelectorAll('.bold.on').forEach(function(b){b.classList.remove('on')});
  if(a&&a.classList&&a.classList.contains('nb')){
    var b=a.closest('.note').querySelector('.bold');
    try{if(b&&document.queryCommandState('bold'))b.classList.add('on')}catch(e){}
  }
}
document.addEventListener('selectionchange',updBold);
document.addEventListener('click',function(e){if(!e.target.closest('.fmenu,[data-font]'))closeFontMenu()});
var SIC='<svg class="sic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>';
var XIC='<svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m2 2 6 6M8 2 2 8"/></svg>';
var PINS='<svg class="spin" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 4h6l-.8 5.2L17 12v2H7v-2l2.8-2.8L9 4z"/><path d="M12 14v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
var MARKS=/[\u0300-\u036f]/g,resSel=-1,resList=[];
function norm(s){s=String(s||'');var o='';for(var i=0;i<s.length;i++){var c=s.charAt(i),d=c.normalize('NFD').replace(MARKS,'');o+=(d.length===1?d:c).toLowerCase().slice(0,1)||c}return o}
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
  inp.oninput=function(){q=inp.value;drawRes()};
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
  var h='<div class="page'+(anim?' in':'')+'"><div class="head"><div><div class="hiw"><div class="hi" id="hi"></div><span class="hm">'+modeObj().t+'</span></div><h1>'+p.t+'</h1><div class="sub">'+p.s+'</div></div>'+
   '<div class="tools"><div class="sbox">'+SIC+'<input class="search" id="q" type="text" placeholder="Buscar" value="'+esc(q)+'" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="sres" aria-autocomplete="list" aria-label="Buscar nas notas"><button type="button" class="sclr" id="sclr" aria-label="Limpar busca"'+(q?'':' hidden')+'>'+XIC+'</button><div class="sres" id="sres" role="listbox"></div></div><button class="add" id="add">Nova nota</button></div></div><div class="grid">';
  if(!f.length)h+='<div class="empty">'+'Nenhuma nota ainda.'+'</div>';
  f.forEach(function(n){
    h+='<div class="note'+(n.p?' pinned':'')+(n.f?' f-'+n.f:'')+'" data-nid="'+n.id+'">'+
    '<button type="button" class="pinb'+(n.p?' on':'')+'" data-pin="'+n.id+'" aria-pressed="'+(n.p?'true':'false')+'" title="'+(n.p?'Desafixar':'Fixar nota')+'" aria-label="'+(n.p?'Desafixar nota':'Fixar nota')+'">'+PIN+'</button>'+
    '<input data-id="'+n.id+'" data-k="t" placeholder="Título" value="'+esc(n.t)+'">'+
    '<div class="nb" contenteditable="true" role="textbox" aria-multiline="true" data-id="'+n.id+'" data-k="b" data-ph="Escreva aqui">'+bodyHtml(n)+'</div>'+
    '<div class="row"><span>'+n.d+'</span><span class="fmt"><button type="button" class="bold" data-bold="'+n.id+'" title="Negrito" aria-label="Negrito">B</button><button type="button" class="fbtn" data-font="'+n.id+'" title="Fonte" aria-label="Trocar fonte">Aa</button></span><button class="del" data-del="'+n.id+'">Excluir</button></div></div>';
  });
  document.getElementById('main').innerHTML=h+'</div></div>';
  drawHi();
  document.getElementById('add').onclick=function(){
    var nid='n'+Date.now();
    data[ck()].unshift({id:nid,u:Date.now(),t:'',b:'',h:1,d:new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})});
    save();nav();render(false);var i=document.querySelector('input[data-id="'+nid+'"]');if(i)i.focus()};
  setupSearch();
  document.querySelectorAll('[data-k]').forEach(function(el){el.oninput=function(){
    var n=findNote(el.getAttribute('data-id'));if(!n)return;
    if(el.isContentEditable){if(el.innerHTML==='<br>')el.innerHTML='';n.b=cleanEl(el);n.h=1}
    else n[el.getAttribute('data-k')]=el.value;
    n.u=Date.now();save()}});
  document.querySelectorAll('.nb').forEach(function(el){
    el.onpaste=function(e){e.preventDefault();var t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)};
    el.ondrop=function(e){e.preventDefault()}});
  document.querySelectorAll('[data-bold],[data-font],[data-pin]').forEach(function(b){
    b.onmousedown=function(e){e.preventDefault()};b.ontouchstart=function(e){if(b.hasAttribute('data-bold'))e.preventDefault()}});
  document.querySelectorAll('[data-bold]').forEach(function(b){b.onclick=function(){
    var nb=b.closest('.note').querySelector('.nb');
    if(document.activeElement!==nb){nb.focus();var s=window.getSelection();if(!s.rangeCount||!nb.contains(s.anchorNode))setCaret(nb,nb.textContent.length)}
    document.execCommand('bold');nb.dispatchEvent(new Event('input'));updBold()}});
  document.querySelectorAll('[data-pin]').forEach(function(b){b.onclick=function(){
    var n=findNote(b.getAttribute('data-pin'));if(!n)return;
    if(n.p)delete n.p;else n.p=1;n.u=Date.now();save();nav();render(false)}});
  document.querySelectorAll('[data-font]').forEach(function(b){b.onclick=function(e){
    e.stopPropagation();var note=b.closest('.note'),had=note.querySelector('.fmenu');closeFontMenu();if(had)return;
    var n=findNote(b.getAttribute('data-font'));if(!n)return;
    var m=document.createElement('div');m.className='fmenu';m.setAttribute('role','menu');
    FONTS.forEach(function(ft){
      var o=document.createElement('button');o.type='button';o.className='fo'+(ft.id?' f-'+ft.id:'')+((n.f||'')===ft.id?' on':'');
      o.textContent=ft.t;o.onmousedown=function(ev){ev.preventDefault()};
      o.onclick=function(ev){ev.stopPropagation();
        if(ft.id)n.f=ft.id;else delete n.f;n.u=Date.now();save();
        note.className='note'+(n.p?' pinned':'')+(n.f?' f-'+n.f:'');closeFontMenu()};
      m.appendChild(o)});
    note.appendChild(m)}});
  document.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){
    var id=b.getAttribute('data-del');data[ck()]=data[ck()].filter(function(x){return x.id!==id});del[id]=Date.now();save();nav();render(false)}});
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
var gptWin=null;
document.getElementById('gpt').onclick=function(){
  var url='https://chatgpt.com/';
  if(isMobile()||matchMedia('(pointer:coarse)').matches){window.open(url,'_blank','noopener');return}
  var W=460,H=screen.availHeight||800,L=(screen.availLeft||0)+(screen.availWidth||1200)-W,T=screen.availTop||0;
  var w=window.open(url,'chatgpt_notas','popup=yes,width='+W+',height='+H+',left='+L+',top='+T+',resizable=yes,scrollbars=yes');
  if(!w){window.open(url,'_blank','noopener');return}
  try{w.opener=null}catch(e){}
  gptWin=w;try{w.focus()}catch(e){}
};
document.addEventListener('click',function(e){if(!e.target.closest('#pop,#bell'))document.getElementById('pop').classList.remove('open')});
function isMobile(){return matchMedia('(max-width:760px)').matches}
function setMenu(open){document.documentElement.classList.toggle('hide-side',!open);try{localStorage.setItem('notas_menu',open?'1':'0')}catch(e){}}
try{if(localStorage.getItem('notas_menu')==='0')document.documentElement.classList.add('hide-side')}catch(e){}
document.getElementById('hide').onclick=function(){setMenu(false)};
document.getElementById('menuBtn').onclick=function(){setMenu(true)};
document.getElementById('scrim').onclick=function(){setMenu(false)};
nav();render(true);themeUI();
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
    if(a&&a.closest&&(a.closest('.note')||a.id==='q')){
      keep={sel:a.id==='q'?'#q':'[data-id="'+a.getAttribute('data-id')+'"][data-k="'+a.getAttribute('data-k')+'"]',s:a.selectionStart,e:a.selectionEnd,st:a.scrollTop,c:a.isContentEditable?getCaret(a):null}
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
  function pull(){
    if(!uid)return;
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
        var r=p&&p.new&&p.new.conteudo;if(r)applyRemote(r)
      }).subscribe()
    }catch(e){rt=null}
  }
  function start(session){
    uid=session.user.id;userName=(session.user.user_metadata||{}).nome||'';drawHi();
    dbDoc={set:function(o){return sb.from('notas').upsert({user_id:uid,conteudo:o,updated_at:new Date().toISOString()}).then(function(r){if(r.error)throw r.error})}};
    hideLogin();out.classList.add('on');setSync('Sincronizando\u2026');pull();
    clearInterval(poll);poll=setInterval(pull,30000);listen()
  }
  function stop(){unlisten();uid=null;userName='';drawHi();dbDoc=null;clearInterval(poll);out.classList.remove('on');setSync('Salvo neste aparelho')}
  window.NotasAuth={logged:function(){return !!uid},setNome:function(n){return sb.auth.updateUser({data:{nome:n}}).then(function(r){if(r.error)throw r.error})}};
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
  window.addEventListener('focus',pull);
  window.addEventListener('online',function(){pull();flush()});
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
