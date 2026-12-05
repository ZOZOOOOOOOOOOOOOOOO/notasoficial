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
