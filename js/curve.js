(function(){
var slab=document.getElementById('slab');if(!slab)return;
var app=slab.querySelector('.app'),NS='http://www.w3.org/2000/svg';
var mq=window.matchMedia('(min-width:761px)');
function mk(cls){var s=document.createElementNS(NS,'svg');s.setAttribute('class','cv '+cls);s.setAttribute('aria-hidden','true');return s}
var sh=mk('sh'),ln=mk('ln');
sh.innerHTML='<defs><filter id="cvb" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="26"/></filter></defs><path id="cvs" filter="url(#cvb)" fill="rgba(0,0,0,.5)"/>';
ln.innerHTML='<path id="cvl" fill="none" style="stroke:var(--line)" stroke-width="1.2"/><path id="cvh" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>';
slab.insertBefore(sh,app);slab.appendChild(ln);
var D=.04,T=.07; /* D = arqueamento (bordas mais altas que o centro), T = inclinacao (direita mais baixa) */
function sc(u){var c=2*u-1;return 1-D*(1-c*c)-T*u}
var RL=46,RR=92,BL=6,BR=34; /* raio esquerdo/direito e quanto cada lateral abaula para fora */
function top(w,h,x){return h*(1-sc(x/w))/2}
/* tudo fica dentro da caixa: as laterais abaulam para fora ate encostar nas bordas (BL / BR), nunca alem delas */
function path(W0,h,dx,dy){
  var w=W0-BL-BR,ox=dx+BL,n=64,p=[],i,x,tr=top(w,h,w),tl=top(w,h,0);
  p.push('M'+ox+','+(dy+RL+tl));
  p.push('Q'+ox+','+(dy+tl)+' '+(ox+RL)+','+(dy+top(w,h,RL)));
  for(i=1;i<=n;i++){x=RL+(w-RL-RR)*i/n;p.push('L'+(ox+x).toFixed(1)+','+(dy+top(w,h,x)).toFixed(1))}
  p.push('Q'+(ox+w)+','+(dy+tr)+' '+(ox+w)+','+(dy+tr+RR));
  p.push('Q'+(ox+w+2*BR)+','+(dy+h/2)+' '+(ox+w)+','+(dy+h-tr-RR));
  p.push('Q'+(ox+w)+','+(dy+h-tr)+' '+(ox+w-RR)+','+(dy+h-top(w,h,w-RR)));
  for(i=n-1;i>=0;i--){x=RL+(w-RL-RR)*i/n;p.push('L'+(ox+x).toFixed(1)+','+(dy+h-top(w,h,x)).toFixed(1))}
  p.push('Q'+ox+','+(dy+h-tl)+' '+ox+','+(dy+h-tl-RL));
  p.push('Q'+(ox-2*BL)+','+(dy+h/2)+' '+ox+','+(dy+RL+tl));
  p.push('Z');return p.join(' ')
}
function topEdge(W0,h,dx,dy){
  var w=W0-BL-BR,ox=dx+BL,n=64,p=[],i,x,tr=top(w,h,w),tl=top(w,h,0);
  p.push('M'+ox+','+(dy+RL+tl));
  p.push('Q'+ox+','+(dy+tl)+' '+(ox+RL)+','+(dy+top(w,h,RL)));
  for(i=1;i<=n;i++){x=RL+(w-RL-RR)*i/n;p.push('L'+(ox+x).toFixed(1)+','+(dy+top(w,h,x)).toFixed(1))}
  p.push('Q'+(ox+w)+','+(dy+tr)+' '+(ox+w)+','+(dy+tr+RR));return p.join(' ')
}
function upd(){
  if(!mq.matches){app.style.clipPath='';return}
  var w=slab.clientWidth,h=slab.clientHeight;if(!w||!h)return;
  app.style.clipPath="path('"+path(w,h,0,0)+"')";app.style.webkitClipPath=app.style.clipPath;
  document.getElementById('cvl').setAttribute('d',path(w,h,80,80));
  document.getElementById('cvh').setAttribute('d',topEdge(w,h,80,80));
  document.getElementById('cvs').setAttribute('d',path(w,h,80,80+34));
  /* svg e maior que a lamina (inset -80px): o desenho comeca em 80,80 */
}
upd();
if(window.ResizeObserver)new ResizeObserver(upd).observe(slab);else window.addEventListener('resize',upd);
(mq.addEventListener?mq.addEventListener('change',upd):mq.addListener(upd));
})();
