# Notas

Site estático. Publique a pasta inteira (com `index.html` na raiz) na Vercel, Netlify ou Cloudflare Pages.

## Ativar a sincronização (Supabase)

1. Crie um projeto em supabase.com.
2. SQL Editor > New query: cole o conteúdo de `supabase.sql` e clique em Run.
3. Project Settings > API: copie a **Project URL** e a chave **anon public**.
4. Abra `js/config.js` e cole os dois valores entre as aspas.
5. Authentication > URL Configuration: em **Site URL**, coloque o endereço do seu site publicado.
6. (Opcional) Authentication > Providers > Email: desative "Confirm email" para entrar logo após criar a conta.
7. Se você já tinha rodado o `supabase.sql` antes, rode também o `supabase-realtime.sql` (liga a sincronização instantânea; sem ele o app continua funcionando, só mais devagar).
8. Publique de novo. No site, toque em **Criar conta**, depois entre com o mesmo e-mail no celular e no PC.

Nunca coloque a chave `service_role` neste projeto. Use apenas a `anon`.

## Instalar como app

Com o site publicado (https), o Chrome mostra o botão de instalar na barra de endereço (computador) ou em "Adicionar à tela inicial" (celular). No iPhone, use Compartilhar > Adicionar à Tela de Início. Também aparece o link "Instalar app" na barra lateral quando o navegador permite.

## Visual novo (vidro fosco + ilha dinâmica + música)

- **Fundo:** `css/bg.jpg` (foto da sala de aula da referência, sem o painel). Para usar outra foto, troque esse arquivo mantendo o nome. Uma foto de 2000 px ou mais de largura fica mais nítida em telas grandes.
- **Tema:** Claro é o visual da referência; Escuro escurece a foto e o vidro. A escolha fica salva neste aparelho.
- **Ilha dinâmica:** pílula no topo, centralizada. Em repouso mostra o status de sincronização, a hora e o equalizador da música. Avisa ao salvar, fixar, criar, excluir (com botão Desfazer), trocar de página, modo ou tema. Ao tocar, abre o painel com saudação, lembrete do dia, player, resumo das notas e atalho de nova nota. Esc ou toque fora fecha.
- **Música "Aurora Drift":** gerada ao vivo no navegador (`js/music.js`), sem arquivo de áudio. Liga na primeira interação, porque os navegadores bloqueiam som automático. Liga e desliga em "Música ambiente" no menu ou no player da ilha. Pausa sozinha com a aba em segundo plano. A escolha e o volume ficam salvos.
