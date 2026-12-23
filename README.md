# FORGE (PWA)

HTML, CSS e JavaScript puros, sem etapa de build.

## Estrutura
- `public/` — o app (4 abas, manifest.json, sw.js, ícones)
- `api/admin-login.js` — função para Vercel
- `netlify/functions/admin-login.js` — função para Netlify
- `lib/verify-password.js` — comparação da senha (só servidor)

## Publicar
Defina a variável de ambiente `ADMIN_PASSWORD` (use uma senha longa e única) e publique.

- **Vercel:** importe o repositório (Framework: Other) ou rode `vercel`. Settings > Environment Variables.
- **Netlify:** importe o repositório ou rode `netlify deploy --prod`. Site configuration > Environment variables.
  O arrastar-e-soltar do Netlify Drop não publica a função.

Após criar ou mudar a variável, faça um novo deploy.

## Testar localmente
`vercel dev` ou `netlify dev`. Um servidor estático comum abre o app, mas o login do ADM não funciona.

## ADM
Na aba Today, toque 3 vezes em `FOUNDATION 01` (canto inferior direito).

## Limites de segurança
- A senha nunca vai para o navegador, mas o painel em si é código do front-end e os dados são locais:
  quem domina o DevTools consegue alterar os dados do próprio aparelho. Se o ADM passar a gravar dados
  compartilhados, o servidor precisa autenticar cada operação.
- Não há limite de tentativas na função. Use senha forte. 
