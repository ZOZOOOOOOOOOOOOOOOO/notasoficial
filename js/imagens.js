/* Capa do perfil e fundo do site: o usuário pode trocar por uma foto dele.
   A foto é reduzida no próprio aparelho. O fundo fica só neste navegador;
   a capa acompanha a conta. */
(function(){
  'use strict';
  var root=document.documentElement,urls={};
  var TIPOS={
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
        aplicar();aviso('check',o.nome+' alterado')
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
      aplicar();aviso('check',TIPOS[tipo].nome+' original restaurado')
    }
  });
  /* ===== capa (banner): <img> própria, em alta resolução, guardada no IndexedDB ===== */
  (function(){
    var img=document.getElementById('capaImg'),inp=document.getElementById('capaFile'),
        bt=document.getElementById('capaSet');
    var LADO=2000,atual=null,mexeu=false;
    function banco(modo,acao){
      return new Promise(function(ok,erro){
        var req=indexedDB.open('notas_imagens',1);
        req.onupgradeneeded=function(){req.result.createObjectStore('img')};
        req.onerror=function(){erro(req.error)};
        req.onsuccess=function(){
          var db=req.result,tx=db.transaction('img',modo),r=acao(tx.objectStore('img'));
          tx.oncomplete=function(){db.close();ok(r.result)};
          tx.onerror=tx.onabort=function(){db.close();erro(tx.error)}
        }
      })
    }
    function mostrar(src){
      if(atual&&atual.indexOf('blob:')===0)URL.revokeObjectURL(atual);
      atual=src;
      if(src){img.src=src;img.hidden=false}else{img.hidden=true;img.removeAttribute('src')}
    }
    function guardar(dataUrl){
      return banco('readwrite',function(s){return s.put(dataUrl,'capa')})
        .then(function(){try{localStorage.removeItem('notas_capa')}catch(e){}})
        .catch(function(){localStorage.setItem('notas_capa',dataUrl)})
    }
    function preparar(foto){
      var w=foto.naturalWidth,h=foto.naturalHeight,k=Math.min(1,LADO/Math.max(w,h));
      var c=tela(w*k,h*k),g=c.getContext('2d');
      g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
      g.imageSmoothingQuality='high';g.drawImage(foto,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',.88)
    }
    /* sincronização pela conta: tabela "capas" (veja supabase-capa.sql).
       meta: uid = dono da capa guardada aqui, t = versão na nuvem, pend = falta enviar */
    var conta=null,versao=0,ocupado=false,deNovo=false,avisou=false;
    function lerMeta(){try{return JSON.parse(ler('notas_capa_meta'))||{}}catch(e){return {}}}
    function gravarMeta(m){try{localStorage.setItem('notas_capa_meta',JSON.stringify(m))}catch(e){}}
    function local(){
      return banco('readonly',function(s){return s.get('capa')}).catch(function(){}).then(function(d){return ler('notas_capa')||d||null})
    }
    function apagarLocal(){
      try{localStorage.removeItem('notas_capa');localStorage.removeItem('notas_capa_meta')}catch(e){}
      return banco('readwrite',function(s){return s['delete']('capa')}).catch(function(){})
    }
    function falhou(e){
      if(avisou)return;avisou=true;
      var semTabela=e&&(e.code==='PGRST205'||e.code==='42P01');
      aviso('warn',semTabela?'Falta rodar o supabase-capa.sql':'Capa ainda não sincronizada')
    }
    function enviar(c,dado){
      var v=versao,t=new Date().toISOString();
      return c.sb.from('capas').upsert({user_id:c.uid,imagem:dado,updated_at:t}).then(function(r){
        if(r.error)throw r.error;
        if(v===versao&&conta===c)gravarMeta({uid:c.uid,t:Date.parse(t),pend:false})
      })
    }
    function sincronizar(){
      var c=conta;if(!c)return;
      if(ocupado){deNovo=true;return}
      ocupado=true;
      var v=versao,m=lerMeta();
      function valido(){return conta===c&&v===versao}
      /* capa de outra conta neste aparelho: não mostrar nem enviar */
      var antes=m.uid&&m.uid!==c.uid?apagarLocal().then(function(){m={};if(valido())mostrar(null)}):Promise.resolve();
      antes.then(local).then(function(dado){
        if(!valido())return;
        if(m.pend&&dado)return enviar(c,dado);
        return c.sb.from('capas').select('updated_at').eq('user_id',c.uid).maybeSingle().then(function(r){
          if(r.error)throw r.error;
          if(!valido())return;
          if(!r.data){if(dado)return enviar(c,dado);return}
          var t=Date.parse(r.data.updated_at);
          if(dado&&m.t===t)return;
          return c.sb.from('capas').select('imagem').eq('user_id',c.uid).maybeSingle().then(function(x){
            if(x.error)throw x.error;
            var nova=x.data&&x.data.imagem;
            if(!valido()||!nova||nova.indexOf('data:image/')!==0)return;
            mostrar(nova);gravarMeta({uid:c.uid,t:t,pend:false});
            return guardar(nova)
          })
        })
      }).catch(falhou).then(function(){
        ocupado=false;if(deNovo){deNovo=false;sincronizar()}
      })
    }
    function trocouConta(){
      var n=window.NotasConta;if(!n)return;
      if(n.uid){
        if(conta&&conta.uid===n.uid)return;
        conta={sb:n.sb,uid:n.uid};avisou=false;sincronizar()
      }else if(conta){
        conta=null;versao++;mostrar(null);apagarLocal()
      }
    }
    window.addEventListener('notas:conta',trocouConta);
    window.addEventListener('focus',sincronizar);
    window.addEventListener('online',sincronizar);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)sincronizar()});
    setInterval(function(){if(!document.hidden)sincronizar()},30000);

    bt.onclick=function(e){e.stopPropagation();inp.click()};
    inp.onchange=function(){
      var file=inp.files&&inp.files[0];inp.value='';
      if(!file)return;
      var u=URL.createObjectURL(file),foto=new Image();
      foto.onload=function(){
        var d;
        try{d=preparar(foto)}catch(e){aviso('warn','Não consegui processar essa imagem');return}
        finally{URL.revokeObjectURL(u)}
        mexeu=true;versao++;mostrar(d);avisou=false;
        gravarMeta({uid:conta?conta.uid:null,pend:true});
        guardar(d).then(function(){aviso('check','Capa alterada')})
          .catch(function(){aviso('warn','Capa trocada, mas não deu para salvar')})
          .then(sincronizar)
      };
      foto.onerror=function(){
        URL.revokeObjectURL(u);
        aviso('warn',/\.(heic|heif)$/i.test(file.name)?'Foto HEIC não abre aqui. Use JPG ou PNG':'Não consegui abrir essa imagem')
      };
      foto.src=u
    };
    /* carrega a capa salva (inclusive a da versão anterior, no localStorage) */
    banco('readonly',function(s){return s.get('capa')}).catch(function(){}).then(function(d){
      if(!mexeu&&!atual)mostrar(ler('notas_capa')||d||null);
      trocouConta()
    })
  })();
  aplicar()
})();
