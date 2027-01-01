# Vrau: como publicar

Faça na ordem. Cada passo depende do anterior.

## 0. Antes de tudo (decisões suas)

- [ ] **Nome.** Pesquise "Vrau", "Vrauu" e "Vral" no INPI, classes 09, 35 e 42, antes de publicar. Trocar depois custa caro.
- [ ] **Advogado.** Validar: modelo de diária e limite de 2 turnos por mês, taxa paga pela empresa (12%, ou 10% para quem é Pro), selo Pro por mérito, adicional da vaga só Pro, motoboy, ocorrências, termos e privacidade.
- [ ] **CNPJ.** A conta de organização na Play Store pede empresa registrada.
- [ ] **Instituição de pagamento.** O sistema já controla saldo, reserva, taxa e repasse, mas não movimenta dinheiro. Escolha uma instituição com Pix, divisão de pagamento (split) e envio de Pix.

Enquanto o pagamento não for integrado, publique só para teste fechado. No Supabase os depósitos nascem **desligados**; não ligue o modo simulado com público de verdade.

## 1. Banco na nuvem (Supabase)

1. Crie um projeto em supabase.com, região São Paulo.
2. **SQL Editor**: cole `banco/instalar-no-supabase.sql` inteiro e rode uma vez.
3. Ainda no SQL Editor, crie o acesso da equipe: `insert into admins (email, nome) values ('seu@email.com', 'Eduardo');`
4. **Authentication › Emails › SMTP**: configure um serviço de e-mail próprio. Sem isso o Supabase só envia para membros do seu projeto.
   Mantenha ligada a opção **Confirm email** (Sign In / Providers › Email).
5. Nos modelos **Confirm signup** e **Magic link/OTP**, use: `<p>Seu código do Vrau: <strong>{{ .Token }}</strong></p>`
6. Em **Project Settings › API**, copie a URL e a chave pública (anon/publishable). A chave `service_role` é secreta: nunca vai para o app, o site ou o GitHub.

## 2. Rotina de cada minuto

Sem ela não há falta automática, conclusão por prazo, lembretes nem avisos no celular.

1. **Edge Functions › Deploy**: crie a função `tarefas` com o conteúdo de `banco/funcoes/tarefas/index.ts` e desligue "Verify JWT" (a função confere um segredo próprio).
2. Em **Secrets**, crie `TAREFAS_SEGREDO` com um texto longo e aleatório.
3. **Integrations › Cron**: novo trabalho, a cada minuto, tipo Edge Function `tarefas`, cabeçalho `x-vrau-segredo` com o mesmo texto.

## 3. Site

1. Em `web/`, copie `.env.example` para `.env` e preencha.
2. `npm install` e `npm run build`. Publique a pasta `dist` na Vercel, Netlify ou Cloudflare Pages.
3. No Supabase, **Authentication › URL Configuration**, coloque o endereço do site.
4. Confira que abrem: `/privacidade`, `/termos` e `/excluir-conta`. A Play Store pede esses endereços.

## 4. App

1. Crie uma conta em expo.dev.
2. Preencha `app/.env` (modelo em `app/.env.example`). Os atalhos abaixo enviam esses valores ao Expo e criam o projeto lá.
3. Avisos no celular: crie um projeto no Firebase com o pacote `br.com.vrau.trabalhador`. Envie o `google-services.json` ao Expo como variável do tipo arquivo, com o nome `GOOGLE_SERVICES_JSON`, e a chave FCM V1 em `npx eas-cli credentials`.
   Mapa: o OpenStreetMap público tem limite de uso. Antes de crescer, contrate um serviço e preencha `EXPO_PUBLIC_TILES_URL`.
4. Teste no seu Android: dois cliques em **Gerar APK de teste.bat** (ou `npm run apk` em `app/`). No fim aparece um link para instalar.
5. Loja: `npm run loja` em `app/` gera o arquivo AAB.

A chave de assinatura fica guardada no Expo. Faça uma cópia em `eas-cli credentials`.
O pacote `br.com.vrau.trabalhador` não pode mudar depois da primeira publicação. Se o nome mudar, troque antes.

Antes de enviar para a loja, teste no aparelho o que o navegador não prova: câmera, localização, digital, botão voltar, teclado, mapa, compartilhar e avisos. Refaça a captura do mapa (`docs/capturas/app-mapa.png`), que saiu sem as ruas.

Para um teste fechado com pagamento de mentira, rode no SQL Editor: `update config set pagamentos_modo = 'simulado';`. Volte para `'desligado'` antes de abrir ao público.

## 5. Play Console

1. Abra a conta (taxa única de US$ 25). Organização precisa do número D-U-N-S, que é gratuito. Conta pessoal nova precisa de teste fechado antes da produção.
2. Crie o app: português do Brasil, gratuito, categoria Negócios. Textos prontos em `docs/FICHA-PLAY-STORE.md`.
3. Envie o AAB em **Teste interno** primeiro. O Google exige Android 16 (API 36) ou mais novo.
4. **Conteúdo do app**: privacidade (URL), exclusão de conta (URL), segurança dos dados, público 18+, classificação indicativa, declaração de recursos financeiros, anúncios (o app mostra vagas patrocinadas: declare **sim**).
5. **Acesso ao app**: o revisor precisa entrar. No Supabase, Authentication › Users, crie `revisor@seudominio` com senha e rode no SQL Editor `insert into contas_com_senha values ('revisor@seudominio');` (só contas dessa lista entram com senha). Complete o cadastro dele e aprove em `/equipe`. Informe e-mail, senha e o caminho "Entrar com senha".
6. Depois dos testes, promova para produção aos poucos (10%, 50%, 100%).

## 6. Ligar o dinheiro de verdade

O encaixe está pronto no banco:

- **Entrada:** `emp_depositar` cria o depósito `pendente`. A integração gera o Pix e grava `pix_copia_cola`. O aviso de pagamento da instituição chama `confirmar_deposito(id, referencia)`, que não credita duas vezes.
- **Saída:** cada turno concluído cria uma linha em `repasses` com bruto, taxa e líquido, `pendente`. A integração envia o Pix e marca `pago` com a referência.
- Só depois disso troque `config.pagamentos_modo` para `real`, pelo SQL Editor. O painel não permite de propósito.
