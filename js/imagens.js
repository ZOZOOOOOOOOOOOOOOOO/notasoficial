/* Capa do perfil e fundo do site: o usuário pode trocar por uma foto dele.
   A foto é reduzida no próprio aparelho e fica salva só neste navegador. */
(function(){
  'use strict';
  var root=document.documentElement,urls={};
  var TIPOS={
    capa:{w:900,h:333,q:.84,nome:'Capa'},
    fundo:{w:2560,h:1434,q:.84,nome:'Fundo'}
  };
  function aviso(k,t){if(window.Ilha)window.Ilha.toast(k,t)}
  function ler(k){try{return localStorage.getItem(k)}catch(e){return null}}

  function cssUrl(prop,dataUrl){
    if(urls[prop]){URL.revokeObjectURL(urls[prop]);delete urls[prop]}
    if(!dataUrl){root.style.removeProperty(prop);return}
    var p=dataUrl.split(','),bin=atob(p[1]),a=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
    urls[prop]=URL.createObjectURL(new Blob([a],{type:'image/jpeg'}));
    root.style.setProperty(prop,'url("'+urls[prop]+'")')
  }
  function tela(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
  function escala(src,w,h){var c=tela(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);return c}
  /* desfoque para dentro dos vidros: reduz e amplia em etapas (funciona também no Safari) */
  function desfocar(c){
    var t=c;[640,320,160,80,48].forEach(function(w){t=escala(t,w,w*c.height/c.width)});
    [96,192,384,640].forEach(function(w){t=escala(t,w,w*c.height/c.width)});
    return t
  }
  function cortar(img,o){
    var r=o.w/o.h,sw=img.naturalWidth,sh=img.naturalHeight;
    if(sw/sh>r)sw=sh*r;else sh=sw/r;
    var w=Math.min(o.w,Math.round(sw)),c=tela(w,w/r),g=c.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,0,0,c.width,c.height);
    return c
  }
  function aplicar(){
    cssUrl('--capa',ler('notas_capa'));
    var f=ler('notas_fundo'),b=ler('notas_fundo_blur');
    cssUrl('--fundo',f&&b?f:null);cssUrl('--fundo-blur',f&&b?b:null);
    Object.keys(TIPOS).forEach(function(t){
      var r=document.getElementById(t+'Reset');if(r)r.hidden=!ler('notas_'+t)
    })
  }
  function salvar(tipo,file){
    var o=TIPOS[tipo],u=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      URL.revokeObjectURL(u);
      var antes={a:ler('notas_'+tipo),b:ler('notas_fundo_blur')};
      try{
        var c=cortar(img,o);
        if(tipo==='fundo')localStorage.setItem('notas_fundo_blur',desfocar(c).toDataURL('image/jpeg',.85));
        localStorage.setItem('notas_'+tipo,c.toDataURL('image/jpeg',o.q));
        aplicar();aviso('check',o.nome+(tipo==='capa'?' alterada':' alterado'))
      }catch(e){
        try{if(tipo==='fundo'){if(antes.b)localStorage.setItem('notas_fundo_blur',antes.b);else localStorage.removeItem('notas_fundo_blur')}}catch(x){}
        aplicar();aviso('warn','Sem espaço para salvar a foto')
      }
    };
    img.onerror=function(){URL.revokeObjectURL(u);aviso('warn','Não consegui abrir essa imagem')};
    img.src=u
  }
  Object.keys(TIPOS).forEach(function(tipo){
    var inp=document.getElementById(tipo+'File'),bt=document.getElementById(tipo+'Set'),rs=document.getElementById(tipo+'Reset');
    bt.onclick=function(e){e.stopPropagation();inp.click()};
    inp.onchange=function(){if(inp.files&&inp.files[0])salvar(tipo,inp.files[0]);inp.value=''};
    rs.onclick=function(e){
      e.stopPropagation();
      try{localStorage.removeItem('notas_'+tipo);if(tipo==='fundo')localStorage.removeItem('notas_fundo_blur')}catch(x){}
      aplicar();aviso('check',TIPOS[tipo].nome+(tipo==='capa'?' original restaurada':' original restaurado'))
    }
  });
  aplicar()
})();
