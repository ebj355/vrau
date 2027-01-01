# Vrau: o que fazer

O código está pronto. Estes passos dependem das suas contas e decisões.

## 1. Ver funcionando no computador

Dois cliques em **Iniciar Vrau.bat**. As contas de teste estão no `README.md`. O código é sempre `123456`.

## 2. Pesquisar o nome no INPI

Em busca.inpi.gov.br, procure **Vrau**, **Vrauu** e **Vral** e olhe as classes 09, 35 e 42. Pode testar o app antes disso, mas não registre domínio, não divulgue e não publique.

## 3. Criar o banco na internet

O APK não conversa com o servidor de teste do seu computador. Ele precisa do Supabase.

1. Crie uma conta e um projeto em supabase.com, região São Paulo.
2. Abra **SQL Editor**, cole o arquivo `banco/instalar-no-supabase.sql` inteiro e clique em Run. Só uma vez.
3. Ainda no SQL Editor, rode com o seu e-mail:
   `insert into admins (email, nome) values ('seu@email.com', 'Eduardo');`
4. Em **Authentication › Emails**, nos modelos **Confirm signup** e **Magic link**, use este texto:
   `<p>Seu código do Vrau: <strong>{{ .Token }}</strong></p>`
5. Copie o endereço do projeto (URL) e a chave **pública** (anon ou publishable). Nunca use a `service_role` nem a secreta.

Sem um serviço de e-mail próprio (SMTP), o Supabase só envia o código para membros do seu projeto. Para o primeiro teste, use o e-mail da sua conta Supabase.

## 4. Gerar o APK

1. Crie uma conta gratuita em expo.dev.
2. Dois cliques em **Gerar APK de teste.bat**. Na primeira vez abre o arquivo de configuração: cole o endereço e a chave do passo 3, salve e feche.
3. Rode o atalho de novo. Ele pede seu login do Expo, cria o projeto e envia o código. Aceite criar o projeto e a chave de assinatura quando ele perguntar.
4. No fim aparece um link. Abra no celular Android e instale.

## 5. Colocar o site no ar

O app de teste só recebe vagas se uma empresa publicar pelo site ligado ao mesmo banco. Siga a parte 3 de `docs/PUBLICAR.md`. Ligue também a rotina de cada minuto (parte 2), que cuida de faltas, prazos e lembretes.

## 6. Testar no celular

- [ ] Entrar com o código do e-mail
- [ ] Enviar documentos com a câmera
- [ ] Aprovar o cadastro em `/equipe`
- [ ] Ver vagas no mapa com a localização ligada
- [ ] Pedir vaga, chegar, começar e concluir um turno
- [ ] Botão voltar, teclado e digital

Para testar pagamentos de mentira, rode no SQL Editor: `update config set pagamentos_modo = 'simulado';`

## 7. Antes da Play Store

- [ ] Nome livre no INPI
- [ ] Advogado: modelo de diária, taxa, regras do Vrau Pro, adicional, termos e privacidade
- [ ] CNPJ e dados da empresa na página de privacidade
- [ ] Empresa de pagamentos contratada e integrada (hoje o dinheiro é simulado)
- [ ] Conta na Play Console (taxa única de US$ 25)

O identificador `br.com.vrau.trabalhador` não muda depois da primeira publicação. Os detalhes estão em `docs/PUBLICAR.md`, e os textos da loja em `docs/FICHA-PLAY-STORE.md`.
