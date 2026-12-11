/* Ilha dinâmica: pílula no topo que mostra o que está acontecendo no app.
   Repouso: status de sincronização + relógio + equalizador da música.
   Avisos rápidos: salvou, fixou, criou, excluiu (com Desfazer), troca de página/modo/tema.
   Toque: abre o painel com saudação, lembrete do dia, player, resumo e atalho de nova nota. */
(function(){
  'use strict';
  var pill=document.getElementById('islp'),inn=document.getElementById('islin'),live=document.getElementById('islLive');
  if(!pill||!inn)return;

  function S(p){return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
  var IC={
    check:S('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    pin:S('<path d="M9 4h6l-.8 5.2L17 12v2H7v-2l2.8-2.8L9 4z"/><path d="M12 14v6"/>'),
    plus:S('<path d="M12 5v14M5 12h14"/>'),
    trash:S('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),
    music:S('<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="16" r="2.2"/>'),
    bell:S('<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    layers:S('<path d="m12 4 9 5-9 5-9-5 9-5z"/><path d="m3 14 9 5 9-5"/>'),
    user:S('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5"/>'),
    moon:S('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
    sun:S('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'),
    warn:S('<path d="M12 4 3 19h18L12 4z"/><path d="M12 10v4M12 17v.5"/>'),
    hi:S('<path d="M7 15a5 5 0 1 1 10 0"/><path d="M12 4v2M4.5 8.5 6 10M19.5 8.5 18 10M3 19h18"/>')
  };

  var mode='idle',exp=false,swT=0,toastT=0,svT=0,sy='local',greeted=false,rafW=0,last={p:0,t:0,d:0};

  function info(){try{return window.NotasInfo?window.NotasInfo():{}}catch(e){return{}}}
  function M(){return window.Musica}
  function mu(){return !!(M()&&M().isOn())}
  function pad(n){return n<10?'0'+n:''+n}
  function hhmm(){var d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

  function size(){pill.style.width=inn.offsetWidth+'px';pill.style.height=inn.offsetHeight+'px'}
  function swap(html,m,cls,after,instant){
    clearTimeout(swT);
    function put(){
      inn.className='islin out'+(cls?' '+cls:'');inn.innerHTML=html;
      pill.setAttribute('data-m',m);mode=m;pill.setAttribute('aria-expanded',m==='x'?'true':'false');
      size();
      requestAnimationFrame(function(){requestAnimationFrame(function(){inn.classList.remove('out')})});
      if(after)after()
    }
    if(instant){put();return}
    inn.classList.add('out');swT=setTimeout(put,130)
  }

  function idleHTML(){
    return '<div class="i-row"><i class="i-dot"></i><span class="i-time">'+hhmm()+'</span><span class="i-eq" aria-hidden="true"><b></b><b></b><b></b><b></b></span></div>'
  }
  function goIdle(instant){if(exp)return;swap(idleHTML(),'idle','',null,instant)}

  function toast(kind,text,o){
    o=o||{};var p=o.p==null?1:o.p,d=o.d||(o.label?5200:2600);
    if(live)live.textContent=text;
    if(exp)return;
    if(p<last.p&&Date.now()-last.t<last.d)return;
    last={p:p,t:Date.now(),d:d};
    clearTimeout(toastT);
    var h='<div class="i-row i-toast k-'+kind+'"><span class="i-ic">'+(IC[kind]||IC.check)+'</span><span class="i-tx">'+esc(text)+'</span>'+(o.label?'<button type="button" class="i-act">'+esc(o.label)+'</button>':'')+'</div>';
    swap(h,'toast','',function(){
      var b=inn.querySelector('.i-act');
      if(b)b.onclick=function(e){e.stopPropagation();clearTimeout(toastT);try{if(o.fn)o.fn()}catch(x){}if(!exp)goIdle()}
    });
    toastT=setTimeout(function(){goIdle()},d)
  }

  /* ---------- painel aberto ---------- */
  var PLAY='<svg class="pl" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="ps" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
  function expHTML(){
    var i=info(),d=new Date();
    var date=d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});date=date.charAt(0).toUpperCase()+date.slice(1);
    var v=Math.round((M()?M().vol():.5)*100);
    return '<div class="i-x">'+
      '<div class="i-hd"><div><div class="i-hi">'+esc((i.saudacao||'Olá')+(i.name?', '+i.name:''))+'</div><div class="i-dt">'+esc(date)+' · <span class="i-time">'+hhmm()+'</span></div></div>'+
      '<button type="button" class="i-close" aria-label="Fechar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>'+
      '<div class="i-ql">Lembrete do dia</div><p class="i-q">'+esc(i.frase||'')+'</p>'+
      '<div class="i-mu"><button type="button" class="i-play'+(mu()?' on':'')+'" data-mus="1" aria-label="Tocar ou pausar a música">'+PLAY+'</button>'+
      '<div class="i-mi"><b>Aurora Drift</b><span class="i-ms">'+(mu()?'Tocando · ambiente futurista':'Pausada · ambiente futurista')+'</span></div>'+
      '<canvas class="i-wave" width="240" height="72" aria-hidden="true"></canvas></div>'+
      '<input class="i-vol" type="range" min="0" max="100" value="'+v+'" style="--v:'+v+'%" aria-label="Volume da música" data-mus="1">'+
      '<div class="i-st"><div><b>'+(i.count==null?0:i.count)+'</b><span>'+esc(i.page||'Notas')+'</span></div><div><b>'+(i.pinned||0)+'</b><span>Fixadas</span></div><div><b>'+(i.total||0)+'</b><span>Total</span></div></div>'+
      '<div class="i-ft"><span class="i-sy"><i class="i-dot"></i><span class="i-sx">'+esc(i.sync||'')+'</span></span><button type="button" class="i-new">Nova nota</button></div>'+
    '</div>'
  }
  function bindX(){
    var pb=inn.querySelector('.i-play'),vo=inn.querySelector('.i-vol'),nw=inn.querySelector('.i-new');
    if(pb)pb.onclick=function(e){e.stopPropagation();if(M())M().toggle()};
    if(vo){vo.oninput=function(){if(M())M().setVol(vo.value/100);vo.style.setProperty('--v',vo.value+'%')};vo.onclick=function(e){e.stopPropagation()}}
    if(nw)nw.onclick=function(e){e.stopPropagation();collapse();var a=document.getElementById('add');if(a)a.click()};
    wave()
  }
  function wave(){
    stopWave();
    var c=inn.querySelector('.i-wave');if(!c)return;
    var g=c.getContext('2d'),W=c.width,H=c.height,buf=null,ph=0,lf=0;
    (function loop(ts){
      rafW=requestAnimationFrame(loop);
      ts=ts||performance.now();
      if(document.hidden||ts-lf<33)return;lf=ts;
      g.clearRect(0,0,W,H);
      var gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,'#ffd60a');gr.addColorStop(.5,'#ff9f0a');gr.addColorStop(1,'#ff375f');
      g.strokeStyle=gr;g.lineWidth=4;g.lineCap='round';g.lineJoin='round';g.beginPath();
      var an=M()&&M().analyser&&M().analyser();
      ph+=.04;
      if(an&&mu()){
        buf=buf||new Uint8Array(an.fftSize);an.getByteTimeDomainData(buf);
        var N=64,step=Math.floor(buf.length/N);
        for(var i=0;i<N;i++){
          var v=(buf[i*step]-128)/128,x=i/(N-1)*W,env=Math.sin(Math.PI*i/(N-1)),y=H/2+Math.max(-1,Math.min(1,v*5))*H*.42*env;
          i?g.lineTo(x,y):g.moveTo(x,y)
        }
      }else{
        for(var k=0;k<=40;k++){var xx=k/40*W,yy=H/2+Math.sin(k*.5+ph)*2*Math.sin(Math.PI*k/40);k?g.lineTo(xx,yy):g.moveTo(xx,yy)}
      }
      g.stroke()
    })()
  }
  function stopWave(){if(rafW){cancelAnimationFrame(rafW);rafW=0}}

  function expand(){
    if(exp)return;
    clearTimeout(toastT);exp=true;
    if(window.NotasSeen)try{window.NotasSeen()}catch(e){}
    swap(expHTML(),'x','x',bindX)
  }
  function collapse(){
    if(!exp)return;
    exp=false;stopWave();swap(idleHTML(),'idle')
  }

  /* ---------- eventos ---------- */
  pill.addEventListener('click',function(e){
    if(e.target.closest('.i-act,.i-play,.i-vol,.i-new'))return;
    if(e.target.closest('.i-close')){collapse();return}
    if(mode!=='x')expand()
  });
  pill.addEventListener('keydown',function(e){
    if((e.key==='Enter'||e.key===' ')&&e.target===pill){e.preventDefault();if(exp)collapse();else expand()}
  });
  document.addEventListener('click',function(e){
    if(!exp)return;
    var path=e.composedPath?e.composedPath():[];
    if(path.indexOf(pill)<0)collapse()
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&exp)collapse()});
  window.addEventListener('resize',size);

  /* ---------- estado ---------- */
  function updMu(){
    var on=mu();
    pill.setAttribute('data-mu',on?'1':'0');
    var sw=document.getElementById('musSw'),b=document.getElementById('mus');
    if(sw)sw.classList.toggle('on',on);
    if(b)b.setAttribute('aria-pressed',on?'true':'false');
    var pb=inn.querySelector('.i-play'),ms=inn.querySelector('.i-ms');
    if(pb)pb.classList.toggle('on',on);
    if(ms)ms.textContent=(on?'Tocando':'Pausada')+' · ambiente futurista'
  }
  function sync(s){
    s=String(s||'');
    var sx=inn.querySelector('.i-sx');if(sx)sx.textContent=s;
    var st=/Sincronizando/i.test(s)?'busy':/Falha|Sem conex/i.test(s)?'err':/Sincronizado/i.test(s)?'ok':'local';
    if(st===sy)return;
    var prev=sy;sy=st;pill.setAttribute('data-sy',st);
    if(st==='err')toast('warn',/Sem conex/i.test(s)?'Sem conexão · salvo aqui':'Falha ao sincronizar',{d:3800});
    else if(st==='ok'&&prev==='busy')toast('check','Sincronizado',{p:0,d:1800})
  }
  function saved(){
    clearTimeout(svT);
    svT=setTimeout(function(){
      var i=info();if(i.logged)return;
      var w=i.words||0;
      toast('check',w?'Salvo · '+w+(w===1?' palavra':' palavras'):'Salvo neste aparelho',{p:0,d:1700})
    },900)
  }
  function greet(){
    if(greeted)return;greeted=true;
    var i=info();
    toast('hi',(i.saudacao||'Olá')+(i.name?', '+i.name:''),{d:3200});
    setTimeout(function(){
      var j=info();
      if(j.seen===false&&!exp)toast('bell','Lembrete do dia',{d:5200,label:'Ver',fn:expand})
    },4200)
  }

  if(M()){M().onchange=function(user){
    updMu();
    if(user)toast('music',mu()?'Música ambiente ligada':'Música desligada',{d:2000})
  }}
  var mb=document.getElementById('mus');
  if(mb)mb.onclick=function(){if(M())M().toggle()};

  setInterval(function(){
    var t=inn.querySelector('.i-time');if(t)t.textContent=hhmm()
  },10000);

  window.Ilha={toast:toast,saved:saved,sync:sync,greet:greet,expand:expand,collapse:collapse};

  goIdle(true);updMu();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
  setTimeout(greet,2600)
})();
