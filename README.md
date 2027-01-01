<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="compartilhado/marca/logo-negativo.svg">
    <img src="compartilhado/marca/logo.svg" alt="Vrau" width="320">
  </picture>
</p>

<p align="center"><strong>Chegou, fechou.</strong><br>Trabalho de um dia, perto de você.</p>

O Vrau liga empresas que precisam de gente para um turno a pessoas que querem uma renda extra. A empresa publica a vaga pelo site. O profissional vê no app o que há por perto, quanto vai receber, e pede a vaga.

<p align="center"><img src="docs/capturas/destaque-play.png" alt="Vrau: trabalho de um dia, perto de você" width="760"></p>

**Situação:** app, site, painel e banco funcionam juntos no teste local. Ainda não foi publicado, e o pagamento é simulado.

[A ideia](#a-ideia) · [Telas](#telas) · [Como funciona](#como-funciona) · [Lógica](#lógica) · [Estrutura](#estrutura) · [Rodar](#rodar-no-computador) · [Marca](#marca)

## A ideia

Um garçom falta no sábado. O mercado precisa de um repositor só na véspera do feriado. Do outro lado, há gente com um dia livre que aceitaria esse turno, mas não fica sabendo.

O Vrau junta os dois lados com três regras simples:

- **Perto:** as vagas aparecem por distância, no raio que a pessoa escolhe.
- **Claro:** o profissional vê o valor líquido antes de pedir.
- **Combinado:** a diária fica reservada quando o turno é confirmado e é liberada quando ele termina.

O profissional escolhe cada turno. Recusar uma vaga não prejudica o perfil.

## Telas

### App do profissional (Android)

<p>
  <img src="docs/capturas/app-abertura.png" alt="Abertura do app" width="190">
  <img src="docs/capturas/app-inicio.png" alt="Início com vagas por perto" width="190">
  <img src="docs/capturas/app-vaga.png" alt="Detalhe da vaga com o valor líquido" width="190">
  <img src="docs/capturas/app-turno.png" alt="Turno com os códigos de chegada" width="190">
</p>

### Site das empresas

![Página inicial do site](docs/capturas/site-1-divulgacao.png)
![Painel da empresa](docs/capturas/site-2-inicio.png)

Há mais imagens em [`docs/capturas`](docs/capturas).

## Como funciona

### O caminho de um turno

```mermaid
sequenceDiagram
    actor E as Empresa (site)
    participant V as Vrau (banco)
    actor P as Profissional (app)
    E->>V: Publica a vaga
    V->>P: Mostra a vaga por distância, com o valor líquido
    P->>V: Pede a vaga
    V->>E: Avisa que há um candidato
    E->>V: Aprova
    V->>V: Reserva a diária na carteira da empresa
    V->>P: Turno confirmado, com os códigos
    P->>V: "Cheguei" (confere a distância até a loja)
    E->>V: Digita o código do profissional
    V->>V: Turno iniciado
    E->>V: Conclui o turno
    V->>P: Registra o pagamento, já com a taxa descontada
    E->>V: Avalia o profissional
    P->>V: Avalia a empresa
```

A empresa também pode marcar **confirmação na hora**: quem pedir primeiro e cumprir as regras fica com a vaga, sem esperar aprovação.

### Situações do turno

```mermaid
stateDiagram-v2
    direction LR
    state "Pedido" as pedido
    state "Confirmado" as confirmado
    state "Em turno" as em_turno
    state "Em análise" as em_analise
    state "Concluído" as concluido
    state "Resolvido" as resolvido
    state "Falta" as falta
    state "Recusado, expirado ou cancelado" as fim
    [*] --> pedido
    pedido --> confirmado: aprovado
    pedido --> fim
    confirmado --> em_turno: código confere
    confirmado --> falta: não avisou a chegada
    confirmado --> fim: cancelado
    confirmado --> em_analise: problema relatado
    em_turno --> concluido: empresa conclui ou prazo vence
    em_turno --> em_analise: problema relatado
    em_analise --> resolvido: acordo ou decisão da equipe
```

### Para onde vai o dinheiro

Exemplo com uma diária de R$ 200,00:

```mermaid
flowchart LR
    A[Empresa deposita] --> B[Saldo disponível]
    B -->|turno confirmado| C[Reservado<br>R$ 200,00]
    C -->|turno concluído| D[Profissional<br>R$ 176,00]
    C -->|taxa de 12%| F[Vrau<br>R$ 24,00]
    C -->|falta ou cancelamento| B
```

## Lógica

Todas as regras ficam no banco. O app e o site só mostram o resultado, então mudar a tela não muda a regra. Os valores marcados com ⚙ são ajustáveis na configuração.

| Assunto | Regra |
|---|---|
| Taxa ⚙ | 12%, descontada da diária. Fica gravada na vaga ao publicar |
| Limite ⚙ | Até 2 turnos por mês do mesmo profissional na mesma empresa |
| Duração ⚙ | De 2 a 10 horas, com intervalo obrigatório nos turnos acima de 4 horas |
| Valor mínimo ⚙ | O profissional recebe pelo menos R$ 12,00 líquidos por hora |
| Chegada ⚙ | Só vale a até 200 metros da loja. O banco guarda a distância, não a posição |
| Código | O profissional mostra o dele e a empresa digita. Com 5 erros, espera 15 minutos |
| Falta ⚙ | Registrada 30 minutos depois do início, se não houver aviso de chegada |
| Conclusão ⚙ | Se a empresa não concluir em 24 horas, o sistema conclui e libera o pagamento |
| Problemas | Podem ser relatados em até 7 dias. Com o turno ainda não pago, o valor fica travado |
| Casos graves | Agressão, acidente e suspeita de furto sempre passam por uma pessoa |
| Motoboy | Mínimo de 21 anos, com CNH e curso de motofrete aprovados |
| Divulgação paga | Banner passa pela equipe e aparece como "Patrocinado" |

### Segurança

- Nenhuma tabela é lida direto: o acesso passa por funções que conferem quem está pedindo.
- O livro-caixa só recebe linhas novas. Nada é alterado nem apagado.
- A empresa não vê CPF, telefone, endereço, documentos nem chave Pix do profissional.
- Documentos ficam em área privada.
- Antes de cada commit, uma trava procura chaves e arquivos que não podem ir ao GitHub.

## Estrutura

```mermaid
flowchart TB
    APP[App do profissional<br>Expo e React Native] --> API
    SITE[Site das empresas e painel da equipe<br>React e Vite] --> API
    API[Funções SQL com as regras] --> DB[(Postgres)]
    ROT[Rotina de cada minuto<br>faltas, prazos e lembretes] --> API
```

| Pasta | O que tem |
|---|---|
| [`app/`](app) | App Android do profissional |
| [`web/`](web) | Site, portal da empresa (`/painel`) e painel da equipe (`/equipe`) |
| [`banco/`](banco) | Tabelas, regras e a rotina de cada minuto |
| [`servidor-local/`](servidor-local) | Imita o Supabase para testar sem conta em lugar nenhum |
| [`compartilhado/`](compartilhado) | Marca, ilustrações e tipos usados pelos dois lados |
| [`docs/`](docs) | Guia técnico, publicação, textos da loja e capturas |

**Tecnologias:** TypeScript, React Native com Expo, React, Vite, Postgres e Supabase.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. No Windows, dê dois cliques em **`Iniciar Vrau.bat`**. Em outros sistemas:

```bash
cd servidor-local
npm install
node servidor.mjs
```

| Conta de teste | Quem é | Endereço |
|---|---|---|
| `empresa@vrau.local` | Dona do Mercado Bom Dia | http://localhost:8787/painel |
| `trabalhador@vrau.local` | Maria Souza | http://localhost:8787/app |
| `equipe@vrau.local` | Equipe Vrau | http://localhost:8787/equipe |

O código de entrada é sempre `123456`. Essas contas só existem no teste local, e pessoas, empresas e dinheiro são fictícios.

Para ver tudo funcionando: publique uma vaga para daqui a 40 minutos, peça no app, aprove no site, toque em "Cheguei", digite o código no site e conclua. Use uma janela anônima para a equipe.

Testes das regras: `cd servidor-local && npm test`.

## Marca

O V é a primeira letra do nome e também um sinal de "feito". O ponto é a faísca: a vaga que aparece na hora.

| Cor | Código | Uso |
|---|---|---|
| Verde mata | `#0A6B4A` | Cor principal |
| Âmbar | `#FFB020` | Ponto da marca e destaques |
| Tinta | `#10201A` | Textos |
| Névoa | `#F3F5F2` | Fundo |

Letra: Figtree. Arquivos do logo em [`compartilhado/marca`](compartilhado/marca).

## O que falta

- [ ] Pesquisa do nome no INPI
- [ ] Banco no Supabase e site no ar
- [ ] APK testado em celular de verdade
- [ ] Revisão do modelo, dos termos e da privacidade por um advogado
- [ ] Pagamento real com uma instituição parceira
- [ ] Publicação na Play Store

O passo a passo está em [`O QUE FAZER.md`](O%20QUE%20FAZER.md) e [`docs/PUBLICAR.md`](docs/PUBLICAR.md). O guia técnico está em [`docs/PARA-DESENVOLVER.md`](docs/PARA-DESENVOLVER.md).

## Autoria

Ideia e projeto de Eduardo Antonio Braga Junior. Todos os direitos reservados, 2026.

Ilustrações: Microsoft Fluent Emoji 3D (licença MIT). Ícones: Lucide (ISC). Letra: Figtree (OFL).
