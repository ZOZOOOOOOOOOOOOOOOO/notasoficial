/* Música ambiente "Aurora Drift": gerada ao vivo no navegador (Web Audio).
   Pads suaves em Ré lídio, sub grave leve, brilhos de vidro com eco e um sopro de ar.
   Nada de arquivo de áudio: não pesa, não repete igual e não tem direitos autorais. */
(function(){
  var AC=window.AudioContext||window.webkitAudioContext;
  var ctx=null,master=null,bus=null,spk=null,an=null,timer=null,closeT=null;
  var on=false,vol=.5,pref=true,nextChord=0,nextSpark=0,ci=0;
  try{var v=parseFloat(localStorage.getItem('notas_vol'));if(v>=0&&v<=1)vol=v}catch(e){}
  try{pref=localStorage.getItem('notas_musica')!=='0'}catch(e){}

  function hz(m){return 440*Math.pow(2,(m-69)/12)}
  // Dmaj9 -> Bm11 -> Gmaj7#11 -> Em9
  var CH=[[38,50,57,61,64,66],[35,47,54,57,62,64],[43,55,59,62,66,73],[40,52,59,62,66,67]];
  var SC=[74,76,78,81,83,86,88,90];
  var CHORD=14;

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
    master.connect(comp);comp.connect(an);an.connect(ctx.destination);

    bus=ctx.createGain();
    var dry=ctx.createGain();dry.gain.value=.62;
    var conv=ctx.createConvolver();conv.buffer=impulse(ctx,3.4,2.6);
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

  function voice(m,t,dur,gain,cut,pn,tri){
    var o1=ctx.createOscillator(),o2=tri?ctx.createOscillator():null,g=ctx.createGain(),g2=tri?ctx.createGain():null,f=ctx.createBiquadFilter(),p=pan(pn);
    o1.type='sine';o1.frequency.value=hz(m);o1.detune.value=-5;
    if(tri){o2.type='triangle';o2.frequency.value=hz(m);o2.detune.value=6;g2.gain.value=.32}
    f.type='lowpass';f.Q.value=.3;
    f.frequency.setValueAtTime(cut*.55,t);f.frequency.linearRampToValueAtTime(cut,t+5);
    var a=5,r=7;
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(gain,t+a);
    g.gain.setValueAtTime(gain,t+dur);
    g.gain.linearRampToValueAtTime(0,t+dur+r);
    o1.connect(g);if(tri){o2.connect(g2);g2.connect(g)}g.connect(f);f.connect(p);p.connect(bus);
    o1.start(t);o1.stop(t+dur+r+.2);if(tri){o2.start(t);o2.stop(t+dur+r+.2)}
  }
  function playChord(t,c){
    voice(c[0],t,CHORD,.15,320,0);          // sub
    for(var i=1;i<c.length;i++)voice(c[i],t+(i-1)*.35,CHORD,.04,1700+i*220,(Math.random()*1.0-.5),i<=2)
  }
  function spark(t){
    var m=SC[Math.floor(Math.random()*SC.length)],f=hz(m);
    var o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain(),g2=ctx.createGain(),p=pan(Math.random()*1.2-.6);
    o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*3.01;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.06,t+.012);g.gain.exponentialRampToValueAtTime(.0004,t+3.4);
    g2.gain.setValueAtTime(0,t);g2.gain.linearRampToValueAtTime(.012,t+.008);g2.gain.exponentialRampToValueAtTime(.0003,t+.9);
    o.connect(g);o2.connect(g2);g.connect(p);g2.connect(p);p.connect(spk);
    o.start(t);o2.start(t);o.stop(t+3.6);o2.stop(t+1)
  }
  function tick(){
    if(!ctx||!on||ctx.state==='closed')return;
    var now=ctx.currentTime;
    while(nextChord<now+8){playChord(nextChord,CH[ci%CH.length]);ci++;nextChord+=CHORD}
    while(nextSpark<now+8){if(nextSpark>now)spark(nextSpark);nextSpark+=2.4+Math.random()*4.4}
  }
  function level(){return Math.max(0,Math.min(1,vol))*.9}
  function fire(user){if(M.onchange){try{M.onchange(!!user)}catch(e){}}}
  function save(k,v){try{localStorage.setItem(k,v)}catch(e){}}

  var M={
    isOn:function(){return on},
    wants:function(){return pref},
    vol:function(){return vol},
    analyser:function(){return an},
    onchange:null,
    start:function(user){
      if(!AC||on)return;
      clearTimeout(closeT);
      if(ctx&&ctx.state!=='closed'){try{ctx.close()}catch(e){}ctx=null}
      try{build()}catch(e){ctx=null;return}
      on=true;if(user){pref=true;save('notas_musica','1')}
      try{ctx.resume()}catch(e){}
      var t=ctx.currentTime;
      master.gain.setValueAtTime(0,t);master.gain.linearRampToValueAtTime(level(),t+3.5);
      nextChord=t+.1;nextSpark=t+3;ci=0;
      clearInterval(timer);timer=setInterval(tick,400);tick();
      fire(user)
    },
    stop:function(user){
      if(!on)return;
      on=false;clearInterval(timer);
      if(user){pref=false;save('notas_musica','0')}
      if(ctx){
        var c=ctx,t=c.currentTime;
        try{master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(0,t+1.2)}catch(e){}
        closeT=setTimeout(function(){try{c.close()}catch(e){}if(ctx===c){ctx=null;an=null}},1500)
      }
      fire(user)
    },
    toggle:function(){if(on)M.stop(true);else M.start(true)},
    setVol:function(v){
      vol=Math.max(0,Math.min(1,v));save('notas_vol',String(vol));
      if(ctx&&master&&on){var t=ctx.currentTime;try{master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(level(),t,.15)}catch(e){}}
    }
  };
  window.Musica=M;

  // O navegador só libera áudio depois de um toque/clique: ligamos na primeira interação.
  function gesture(e){
    var t=e&&e.target;
    if(t&&t.closest&&t.closest('[data-mus]'))return;
    if(on){if(ctx&&ctx.state==='suspended'){try{ctx.resume()}catch(x){}}return}
    if(pref&&!document.hidden)M.start(false)
  }
  ['pointerdown','touchend','click','keydown'].forEach(function(ev){document.addEventListener(ev,gesture,true)});

  // aba em segundo plano: pausa para economizar bateria
  document.addEventListener('visibilitychange',function(){
    if(!ctx||!on)return;
    try{if(document.hidden)ctx.suspend();else ctx.resume()}catch(e){}
  })
})();
