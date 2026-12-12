/* Layout em 3 paineis (desktop largo): as ferramentas vao para o painel da direita; no resto, voltam para o menu. */
(function(){
var tools=document.getElementById('tools'),rs=document.getElementById('rside'),side=document.querySelector('.side'),foot=document.querySelector('.side .foot');
if(!tools||!rs||!side||!foot)return;
var mq=window.matchMedia('(min-width:1101px)');
function place(){
  if(mq.matches){if(tools.parentNode!==rs)rs.appendChild(tools)}
  else if(tools.parentNode!==side||tools.nextElementSibling!==foot){side.insertBefore(tools,foot)}
}
place();
(mq.addEventListener?mq.addEventListener('change',place):mq.addListener(place));
})();
