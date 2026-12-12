/* Música ambiente "Aurora Drift": gerada ao vivo no navegador (Web Audio).
   Pads suaves em Ré lídio, sub grave leve, brilhos de vidro com eco e um sopro de ar.
   Nada de arquivo de áudio: não pesa, não repete igual e não tem direitos autorais. */
(function(){
  var AC=window.AudioContext||window.webkitAudioContext;
  var ctx=null,master=null,bus=null,spk=null,an=null,timer=null,closeT=null;
  var on=false,vol=.5,pref=true,nextChord=0,nextSpark=0,ci=0,tries=0,sil=null;
  var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  try{var v=parseFloat(localStorage.getItem('notas_vol'));if(v>=0&&v<=1)vol=v}catch(e){}
  try{pref=localStorage.getItem('notas_musica')!=='0'}catch(e){}

  function hz(m){return 440*Math.pow(2,(m-69)/12)}
  // Dmaj9 -> Bm11 -> Gmaj7#11 -> Em9
  var CH=[[38,50,57,61,64,66],[35,47,54,57,62,64],[43,55,59,62,66,73],[40,52,59,62,66,67]];
  var SC=[74,76,78,81,83,86,88,90];
  var CHORD=14,MAKEUP=2.4;

  function impulse(c,sec,decay){
    var n=Math.floor(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate);
    for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,decay)}
    return b
  }
  function pan(p){
    if(ctx.createStereoPanner){var s=ctx.createStereoPanner();s.pan.value=p;return s}
    var g=ctx.createGain();return g
  }

  function build(){
    ctx=new AC({latencyHint:'playback'});
    master=ctx.createGain();master.gain.value=0;
    var comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-20;comp.ratio.value=3;comp.attack.value=.05;comp.release.value=.4;
    an=ctx.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.85;
    var mk=ctx.createGain();mk.gain.value=MAKEUP;
    var lim=ctx.createDynamicsCompressor();
    lim.threshold.value=-4;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.003;lim.release.value=.12;
    master.connect(comp);comp.connect(mk);mk.connect(lim);lim.connect(an);an.connect(ctx.destination);
    ctx.onstatechange=function(){if(ctx&&ctx.state==='running')tries=0;fire(false)};

    bus=ctx.createGain();
    var dry=ctx.createGain();dry.gain.value=.62;
    var conv=ctx.createConvolver();conv.buffer=impulse(ctx,2.6,2.6);
    var wet=ctx.createGain();wet.gain.value=.6;
    bus.connect(dry);dry.connect(master);
    bus.connect(conv);conv.connect(wet);wet.connect(master);

    // brilhos: bus próprio com eco ping-pong suave
    spk=ctx.createGain();spk.gain.value=1;
    var dl=ctx.createDelay(2),fb=ctx.createGain(),lp=ctx.createBiquadFilter();
    dl.delayTime.value=.47;fb.gain.value=.4;lp.type='lowpass';lp.frequency.value=2600;
    spk.connect(bus);spk.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(bus);

    // sopro de ar
    var nb=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),nd=nb.getChannelData(0);
    for(var i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    var ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;
    var bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=3400;bp.Q.value=.6;
    var ng=ctx.createGain();ng.gain.value=.011;
    var lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.07;lg.gain.value=.008;
    lfo.connect(lg);lg.connect(ng.gain);
    ns.connect(bp);bp.connect(ng);ng.connect(bus);
    ns.start();lfo.start()
  }

  function voice(m,t,dur,gain,cut,pn,tri,att){
    var o1=ctx.createOscillator(),o2=tri?ctx.createOscillator():null,g=ctx.createGain(),g2=tri?ctx.createGain():null,f=ctx.createBiquadFilter(),p=pan(pn);
    o1.type='sine';o1.frequency.value=hz(m);o1.detune.value=-5;
    if(tri){o2.type='triangle';o2.frequency.value=hz(m);o2.detune.value=6;g2.gain.value=.32}
    f.type='lowpass';f.Q.value=.3;
    var a=att||5,r=7;
    f.frequency.setValueAtTime(cut*.55,t);f.frequency.linearRampToValueAtTime(cut,t+a);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain,t+a);
    g.gain.setValueAtTime(gain,t+dur);
    g.gain.linearRampToValueAtTime(0,t+dur+r);
    o1.connect(g);if(tri){o2.connect(g2);g2.connect(g)}g.connect(f);f.connect(p);p.connect(bus);
    o1.start(t);o1.stop(t+dur+r+.2);if(tri){o2.start(t);o2.stop(t+dur+r+.2)}
  }
  function playChord(t,c,first){
    var a=first?1.4:5;
    voice(c[0],t,CHORD,.11,320,0,false,a);          // sub
    for(var i=1;i<c.length;i++)voice(c[i],t+(first?0:(i-1)*.35),CHORD,.07,1900+i*220,(Math.random()*1.0-.5),i<=2,a);
    // dobra uma oitava acima: celular quase não toca grave, isso garante som audível
    voice(c[2]+12,t,CHORD,.05,2400,-.25,false,a);
    voice(c[3]+12,t,CHORD,.05,2400,.25,false,a)
  }
  function spark(t){
    var m=SC[Math.floor(Math.random()*SC.length)],f=hz(m);
    var o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),g2=ctx.createGain(),p=pan(Math.random()*1.2-.6);
    o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*3.01;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09,t+.012);g.gain.exponentialRampToValueAtTime(.0004,t+3.4);
    g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(.012,t+.008);g2.gain.exponentialRampToValueAtTime(.0003,t+.9);
    o.connect(g);o2.connect(g2);g.connect(p);g2.connect(p);p.connect(spk);
    o.start(t);o2.start(t);o.stop(t+3.6);o2.stop(t+1)
  }
  function tick(){
    if(!ctx||!on||ctx.state==='closed')return;
    var now=ctx.currentTime;
    while(nextChord<now+8){playChord(nextChord,CH[ci%CH.length],ci===0);ci++;nextChord+=CHORD}
    while(nextSpark<now+8){if(nextSpark>now)spark(nextSpark);nextSpark+=2.4+Math.random()*4.4}
  }
  function level(){return Math.max(0,Math.min(1,vol))}
  function fire(user){if(M.onchange){try{M.onchange(!!user)}catch(e){}}}
  function save(k,v){try{localStorage.setItem(k,v)}catch(e){}}

  /* iPhone: o Web Audio fica mudo com a chave lateral em silencioso.
     audioSession 'playback' (iOS 16.4+) resolve; nos mais antigos, um <audio> silencioso em loop faz o mesmo. */
  function session(playing){
    try{if(navigator.audioSession)navigator.audioSession.type=playing?'playback':'auto'}catch(e){}
    if(!IOS||navigator.audioSession)return;
    try{
      if(playing){
        if(!sil){
          var n=800,u=new Uint8Array(44+n),dv=new DataView(u.buffer);
          function w(o,t){for(var k=0;k<t.length;k++)u[o+k]=t.charCodeAt(k)}
          w(0,'RIFF');dv.setUint32(4,36+n,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);
          dv.setUint32(24,8000,true);dv.setUint32(28,8000,true);dv.setUint16(32,1,true);dv.setUint16(34,8,true);w(36,'data');dv.setUint32(40,n,true);
          for(var j=0;j<n;j++)u[44+j]=128;
          sil=new Audio(URL.createObjectURL(new Blob([u],{type:'audio/wav'})));
          sil.loop=true;sil.setAttribute('playsinline','');sil.volume=.01
        }
        var pr=sil.play();if(pr&&pr.catch)pr.catch(function(){})
      }else if(sil){sil.pause()}
    }catch(e){}
  }
  // iOS só "destrava" o áudio se algo tocar dentro do toque: um buffer de 1 amostra basta
  function kick(){
    try{var b=ctx.createBuffer(1,1,22050),sr=ctx.createBufferSource();sr.buffer=b;sr.connect(ctx.destination);sr.start(0)}catch(e){}
  }
  function wake(){
    if(!ctx||ctx.state==='running'||ctx.state==='closed')return;
    try{var r=ctx.resume();if(r&&r.catch)r.catch(function(){})}catch(e){}
  }

  var M={
    // "ligada" de verdade: pedido do usuário E o áudio realmente rodando
    isOn:function(){return on&&!!ctx&&ctx.state==='running'},
    wants:function(){return pref},
    vol:function(){return vol},
    analyser:function(){return an},
    onchange:null,
    start:function(user){
      if(!AC||on)return;
      clearTimeout(closeT);
      if(ctx&&ctx.state!=='closed'){try{ctx.close()}catch(e){}ctx=null}
      session(true);
      try{build()}catch(e){ctx=null;session(false);return}
      on=true;tries=0;if(user){pref=true;save('notas_musica','1')}
      kick();wake();
      var t=ctx.currentTime;
      master.gain.setValueAtTime(0,t);master.gain.linearRampToValueAtTime(level(),t+1.6);
      nextChord=t+.05;nextSpark=t+2;ci=0;
      clearInterval(timer);timer=setInterval(tick,400);tick();
      fire(user)
    },
    stop:function(user){
      if(!on)return;
      on=false;clearInterval(timer);tries=0;
      if(user){pref=false;save('notas_musica','0')}
      session(false);
      if(ctx){
        var c=ctx,t=c.currentTime;
        try{master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(0,t+1.2)}catch(e){}
        closeT=setTimeout(function(){try{c.close()}catch(e){}if(ctx===c){ctx=null;an=null}},1500)
      }
      fire(user)
    },
    toggle:function(){
      if(on){
        // pedido de ligar mas o navegador ainda não liberou o som: tenta de novo antes de desligar
        if((ctx&&ctx.state==='running')||tries>0){M.stop(true)}
        else{tries++;wake()}
        return
      }
      M.start(true)
    },
    setVol:function(v){
      vol=Math.max(0,Math.min(1,v));save('notas_vol',String(vol));
      if(ctx&&master&&on){var t=ctx.currentTime;try{master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level(),t,.15)}catch(e){}}
    }
  };
  window.Musica=M;

  /* O navegador só libera áudio depois de um toque/clique de verdade.
     Só "click" e "keydown" ligam (pointerdown/touchend de rolagem não liberam o som no celular);
     os outros só tentam retomar um áudio que ficou suspenso. */
  function gesture(e){
    var t=e&&e.target,ty=e&&e.type;
    if(t&&t.closest&&t.closest('[data-mus]'))return;
    if(on){wake();return}
    if((ty==='click'||ty==='keydown')&&pref&&!document.hidden)M.start(false)
  }
  ['pointerup','touchend','click','keydown'].forEach(function(ev){document.addEventListener(ev,gesture,true)});

  /* Sair do app / trocar de aba: antes o contexto era suspenso no meio da onda, o que estalava ("travadinho").
     Agora o volume desce suave (~0,25 s) e só então o áudio é suspenso; ao voltar, retoma em silêncio e sobe suave. */
  var susT=null;
  function duck(){
    if(!ctx||!on||!master)return;
    clearTimeout(susT);
    try{var t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.setTargetAtTime(0,t,.05)}catch(e){}
    susT=setTimeout(function(){
      if(document.hidden&&ctx&&on&&ctx.state==='running'){try{ctx.suspend()}catch(e){}if(sil)try{sil.pause()}catch(e){}}
    },320)
  }
  function unduck(){
    if(!ctx||!on||!master)return;
    clearTimeout(susT);
    try{var t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(0,t);master.gain.linearRampToValueAtTime(level(),t+.9)}catch(e){}
    wake();if(sil&&IOS){try{var pr=sil.play();if(pr&&pr.catch)pr.catch(function(){})}catch(e){}}
  }
  document.addEventListener('visibilitychange',function(){document.hidden?duck():unduck()});
  window.addEventListener('pagehide',duck);
  window.addEventListener('pageshow',function(){if(!document.hidden)unduck()});
})();
