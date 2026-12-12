(function(){
var slab=document.getElementById('slab');if(!slab)return;
var app=slab.querySelector('.app'),NS='http://www.w3.org/2000/svg';
var mq=window.matchMedia('(min-width:761px)');
function mk(cls){var s=document.createElementNS(NS,'svg');s.setAttribute('class','cv '+cls);s.setAttribute('aria-hidden','true');return s}
var sh=mk('sh'),ln=mk('ln');
sh.innerHTML='<defs><filter id="cvb" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="26"/></filter></defs><path id="cvs" filter="url(#cvb)" fill="rgba(0,0,0,.5)"/>';
ln.innerHTML='<path id="cvl" fill="none" style="stroke:var(--line)" stroke-width="1.2"/><path id="cvh" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>';
slab.insertBefore(sh,app);slab.appendChild(ln);
var D=.035,T=.05,R=46; /* D = arqueamento (bordas mais altas que o centro), T = inclinacao (direita mais baixa) */
function sc(u){var c=2*u-1;return 1-D*(1-c*c)-T*u}
function path(w,h,dx,dy){
  function top(x){return h*(1-sc(x/w))/2}
  function bot(x){return h-top(x)}
  var n=64,p=[],i,x;
  p.push('M'+(dx)+','+(dy+R));
  p.push('A'+R+' '+R+' 0 0 1 '+(dx+R)+','+(dy+top(R)));
  for(i=1;i<=n;i++){x=R+(w-2*R)*i/n;p.push('L'+(dx+x).toFixed(1)+','+(dy+top(x)).toFixed(1))}
  p.push('A'+R+' '+R+' 0 0 1 '+(dx+w)+','+(dy+top(w)+R));
  p.push('L'+(dx+w)+','+(dy+bot(w)-R));
  p.push('A'+R+' '+R+' 0 0 1 '+(dx+w-R)+','+(dy+bot(w-R)));
  for(i=n-1;i>=0;i--){x=R+(w-2*R)*i/n;p.push('L'+(dx+x).toFixed(1)+','+(dy+bot(x)).toFixed(1))}
  p.push('A'+R+' '+R+' 0 0 1 '+dx+','+(dy+h-R));
  p.push('Z');return p.join(' ')
}
function topEdge(w,h,dx,dy){
  var n=64,p=['M'+dx+','+(dy+R)],i,x;
  function top(x){return h*(1-sc(x/w))/2}
  p.push('A'+R+' '+R+' 0 0 1 '+(dx+R)+','+(dy+top(R)));
  for(i=1;i<=n;i++){x=R+(w-2*R)*i/n;p.push('L'+(dx+x).toFixed(1)+','+(dy+top(x)).toFixed(1))}
  p.push('A'+R+' '+R+' 0 0 1 '+(dx+w)+','+(dy+top(w)+R));return p.join(' ')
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
