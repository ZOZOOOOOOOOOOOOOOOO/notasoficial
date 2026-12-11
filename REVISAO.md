# Revisão do site Notas: desempenho e música no celular

## 1. Por que a música não tocava no celular

Reproduzi o problema num Chromium simulando celular e medi o áudio. Havia quatro causas:

1. **Volume baixo demais.** Com o toque inicial a música "ligava", mas o pico de áudio era de ~0,007 em 1 s e ~0,05 em 6 s (cerca de −23 dB). Os acordes tinham ataque de 5 s e o fade-in geral levava 3,5 s. O grave (Ré 2, ~73 Hz) não existe em alto-falante de celular. Resultado: parecia mudo.
2. **Ligava no evento errado.** O código ligava no `pointerdown`, que no celular não conta como "toque que libera áudio". O site mostrava "música ligada" (equalizador animado), mas o som estava travado. Ao tocar no botão para ligar, ele desligava.
3. **iPhone com a chave lateral em silencioso.** O Web Audio fica mudo nesse caso. Não havia tratamento.
4. **Áudio "interrompido".** Depois de ligação, bloqueio de tela ou troca de app, o iOS deixa o áudio em estado `interrupted`, e o código só tratava `suspended`.

### O que foi corrigido (`js/music.js`)
- Só `click` e `keydown` ligam a música. `touchend` e `pointerup` apenas retomam um áudio suspenso.
- O iOS agora é "destravado" dentro do toque com um buffer silencioso. Isso é feito por `navigator.audioSession = 'playback'` (iOS 16.4+) ou, em iOS mais antigo, por um `<audio>` silencioso em loop. Em ambos os casos a música toca mesmo com o aparelho em silencioso.
- O estado "ligada" agora só aparece quando o áudio está realmente rodando. Se o navegador ainda não liberou o som, o botão tenta de novo antes de desligar.
- Primeiro acorde com ataque de 1,4 s e fade-in de 1,6 s: o som aparece em 1 a 2 s.
- Mais corpo na faixa que o celular reproduz (dobras uma oitava acima), ganho de compensação e limitador para não estourar.
- Reverb mais curto (2,6 s em vez de 3,4 s), para gastar menos CPU.

**Medição depois da correção** (Chromium simulando celular): pico ~0,34 em 2 s e ~0,4 no máximo com volume 50%; ~0,7 com volume 100%, sem distorção. Ligar e desligar por toque real no botão da ilha funciona. Respeita quem tinha desligado a música antes (não liga sozinha).

## 2. Desempenho (para ficar mais liso)

| Onde | Problema | Correção |
|---|---|---|
| Busca | A cada tecla, cada nota passava por `DOMParser` e a normalização de acentos rodava caractere por caractere | Texto das notas em cache, normalização rápida (resultado idêntico, validado) e debounce de 90 ms |
| Sincronização | `pull` disparava junto em foco, visibilidade e a cada 30 s (mesmo com a aba oculta); o eco do seu próprio salvamento voltava pelo realtime e refazia comparações pesadas | Throttle de 2 s, polling só com a aba visível, e ignora o eco do próprio envio |
| Ilha, onda | Canvas desenhava a 60 fps, até com a aba oculta ou com a música parada | 30 fps e pausa quando a aba está oculta |
| Service worker | Rede primeiro para tudo: em conexão ruim, cada arquivo esperava a rede antes de abrir | Páginas: rede primeiro. JS, CSS e imagens: cache na hora e atualiza em segundo plano. Cache v15 |
| Carregamento | Scripts no fim do `<body>` só começavam a baixar no final; o fundo só era descoberto depois do CSS | Scripts com `defer` no `<head>` (mesma ordem), `preload` do fundo e `preconnect` ao Supabase |
| Fundo | `bg.jpg` de 102 KB | `bg.webp` de 33 KB (−68%), com JPG de reserva via `image-set` |
| Rolagem | A rolagem "vazava" para a página e dava elástico | `overscroll-behavior: contain` nas listas |
| iPhone | Campos com fonte menor que 16 px (busca e notas) fazem o Safari dar zoom ao focar | 16 px no celular (muda levemente o tamanho do texto da nota no celular) |
| Login | Dois `backdrop-filter` empilhados (overlay + cartão) pesam em celular | Só o cartão desfoca no celular |

## 3. Não alterei (sugestões futuras)
- `js/supabase.js` tem 222 KB e é metade do peso do site. Dá para trocar por uma build menor ou usar a API REST direto.
- `render()` refaz toda a lista (`innerHTML`) a cada fixar, excluir ou receber dado remoto. Com poucas notas é imperceptível. Com centenas, vale usar delegação de eventos e atualizar só a nota alterada.
- Em cada tecla, `cleanEl()` percorre o DOM da nota para limpar o HTML. Um debounce curto ajudaria em notas muito longas.

## 4. Como publicar
Publique a pasta inteira de novo. Como o cache mudou para `notas-v15`, o celular pega a versão nova na primeira abertura ou na segunda. No iPhone instalado como app, feche e abra o app uma vez.

## 5. Limite do teste
Testei em Chromium simulando celular (áudio medido, toque real, service worker, busca, tema, ilha). **Não tive um iPhone ou Android físicos.** A parte da chave de silencioso do iOS segue a técnica padrão, mas não pude ouvi-la num aparelho real. Se ainda ficar mudo depois de publicar, me diga o modelo do celular e o navegador.
