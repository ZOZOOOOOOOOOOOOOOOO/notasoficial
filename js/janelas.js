/* Celular: navegação entre as três janelas (Perfil, Notas, Lembrete). */
(function(){
  'use strict';
  var app=document.querySelector('.app'),bar=document.getElementById('mtabs');
  var bts=bar.querySelectorAll('button'),atual='main',mq=matchMedia('(max-width:999px)');
  function el(n){return app.querySelector(':scope>.'+n)}
  function marcar(n){atual=n;Array.prototype.forEach.call(bts,function(b){
    var on=b.getAttribute('data-j')===n;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'true':'false')})}
  function ir(n,seco){
    if(!mq.matches)return;
    marcar(n);
    app.scrollTo({left:el(n).offsetLeft-16,behavior:seco?'auto':'smooth'})
  }
  Array.prototype.forEach.call(bts,function(b){b.onclick=function(){ir(b.getAttribute('data-j'))}});
  var t;
  app.addEventListener('scroll',function(){
    clearTimeout(t);t=setTimeout(function(){
      var i=Math.round(app.scrollLeft/(el('main').offsetWidth+8));
      marcar(['side','main','right'][Math.max(0,Math.min(2,i))])
    },80)
  },{passive:true});
  window.addEventListener('resize',function(){ir(atual,true)});
  window.Janelas={ir:ir};
  ir('main',true)
})();
