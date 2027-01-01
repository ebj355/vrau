<p align="center">
  <img src="compartilhado/marca/logo-github.png" alt="Vrau" width="440">
</p>

<p align="center"><strong>Chegou, fechou.</strong><br>Trabalho de um dia, perto de você.</p>

O Vrau liga empresas que precisam de gente para um turno a pessoas que querem uma renda extra. A empresa publica a vaga pelo site. O profissional vê no app o que há por perto, quanto vai receber, e pede a vaga.

<p align="center"><img src="docs/capturas/destaque-play.png" alt="Vrau: trabalho de um dia, perto de você" width="760"></p>

**Situação:** app, site, painel e banco funcionam juntos no teste local. Ainda não foi publicado, e o pagamento é simulado.

[A ideia](#a-ideia) · [Telas](#telas) · [Como funciona](#como-funciona) · [Como ganha dinheiro](#como-o-vrau-ganha-dinheiro) · [Lógica](#lógica) · [Estrutura](#estrutura) · [Rodar](#rodar-no-computador) · [Marca](#marca)

## A ideia

Um garçom falta no sábado. O mercado precisa de um repositor só na véspera do feriado. Do outro lado, há gente com um dia livre que aceitaria esse turno, mas não fica sabendo.

O Vrau junta os dois lados com três regras simples:

- **Perto:** as vagas aparecem por distância, no raio que a pessoa escolhe.
- **Claro:** o valor que está na vaga é o valor que o profissional recebe.
- **Combinado:** a diária fica reservada quando o turno é confirmado e é liberada quando ele termina.

O profissional escolhe cada turno. Recusar uma vaga não prejudica o perfil.

**Quem trabalha bem ganha mais:** com turnos concluídos, boa nota e sem faltas, o profissional vira [Vrau Pro](#3-vrau-pro-trabalhar-bem-é-recompensado) e paga taxa menor.

## Telas

### App do profissional (Android)

<p>
  <img src="docs/capturas/app-abertura.png" alt="Abertura do app" width="190">
  <img src="docs/capturas/app-inicio.png" alt="Início com vagas por perto" width="190">
  <img src="docs/capturas/app-vaga.png" alt="Detalhe da vaga com o valor que a pessoa recebe" width="190">
  <img src="docs/capturas/app-turno.png" alt="Turno com os códigos de chegada" width="190">
  <img src="docs/capturas/app-pro.png" alt="Tela Vrau Pro com os critérios do selo" width="190">
</p>

### Site das empresas

![Página inicial do site](docs/capturas/site-1-divulgacao.png)
![Painel da empresa](docs/capturas/site-2-inicio.png)

Há mais imagens em [`docs/capturas`](docs/capturas).

## Como funciona

### O caminho de um turno

<p align="center"><img src="docs/diagramas/caminho-do-turno.png" alt="Caminho de um turno: a empresa publica, o profissional pede, a empresa aprova, a diária é reservada, o profissional chega, o código é conferido, o turno é concluído e pago, e os dois lados se avaliam" width="100%"></p>

A empresa também pode marcar **confirmação na hora**: quem pedir primeiro e cumprir as regras fica com a vaga, sem esperar aprovação.

### Situações do turno

<p align="center"><img src="docs/diagramas/situacoes-do-turno.png" alt="Situações do turno: pedido, confirmado, em turno, concluído, falta, em análise, resolvido e encerrado" width="620"></p>

## Como o Vrau ganha dinheiro

São três fontes. A primeira já funciona no sistema, com dinheiro simulado. As outras duas são os próximos passos.

| Fonte | Quem paga | Situação |
|---|---|---|
| Taxa por turno | Empresa | Pronta no teste local |
| Vaga urgente | Empresa | Banners prontos. Falta o topo da lista e o selo |
| Vrau Pro | Empresa (adicional em vaga só Pro) | Pronto no teste local |

### 1. Taxa por turno

A empresa coloca saldo na carteira e define quanto vai gastar por pessoa. Na mesma hora, o formulário mostra a divisão. Exemplo com um total de R$ 200,00:

| | Valor | Quem vê |
|---|---|---|
| Valor na vaga | **R$ 176,00** | Empresa e profissional |
| Taxa do Vrau (12%) | R$ 24,00 | Só a empresa |
| Total da empresa | R$ 200,00 | Só a empresa |

A vaga já é publicada com R$ 176,00. O profissional trabalha e recebe R$ 176,00. Ele nunca vê um valor maior que depois diminui.

<p align="center"><img src="docs/diagramas/dinheiro.png" alt="Caminho do dinheiro: a empresa deposita e R$ 200,00 ficam reservados. Profissional comum recebe R$ 176,00 e o Vrau R$ 24,00. Pro em vaga normal recebe R$ 180,00 e o Vrau R$ 20,00. Em vaga só Pro a empresa paga R$ 6,00 a mais, o Pro recebe R$ 180,00 e o Vrau R$ 26,00" width="100%"></p>

O Vrau só ganha a taxa quando o turno termina. Se houver falta ou cancelamento, a reserva volta para a empresa.

### 2. Vaga urgente

Publicar é sempre grátis. Quem tem pressa paga para aparecer primeiro, e o destaque depende de quanto investe:

| Plano | Topo da lista | Selo "Urgente" | Banner | Preço inicial ⚙ |
|---|---|---|---|---|
| Normal | | | | Grátis |
| Urgente | Sim | Sim | Reduzido, na vitrine "Em destaque" | R$ 14,90 por dia |
| Urgente Mais | Sim, antes do Urgente | Sim | Grande, no início, na lista e na busca | R$ 39,90 por dia |

Toda vaga paga aparece também como "Patrocinado", para o profissional saber por que ela está no topo. O topo vale dentro do raio de quem procura: uma vaga longe demais não passa na frente.

### 3. Vrau Pro: trabalhar bem é recompensado

O selo é conquistado, nunca comprado. É Pro quem:

- concluiu **5 turnos** ou mais;
- tem **nota 4,7** ou mais;
- não faltou nos últimos **60 dias**;
- não teve, no mesmo prazo, um problema relatado pela empresa e decidido por inteiro contra ele.

Recusar vaga não tira o selo.

**Para o profissional:** a taxa cai de 12% para **10%**, então ele recebe mais. Numa vaga de R$ 200,00 no total, recebe R$ 180,00 em vez de R$ 176,00.

**Para a empresa:** pode publicar uma **vaga só Pro** e convidar profissionais Pro da região, mesmo quem nunca trabalhou com ela. Custa **R$ 6,00** a mais por pessoa confirmada, cobrados só quando há pagamento.

| Vaga de R$ 200,00 | Profissional recebe | Empresa paga | Vrau fica com |
|---|---|---|---|
| Profissional comum | R$ 176,00 | R$ 200,00 | R$ 24,00 |
| Profissional Pro, vaga normal | R$ 180,00 | R$ 200,00 | R$ 20,00 |
| Vaga só Pro | R$ 180,00 | R$ 206,00 | R$ 26,00 |

Todos os números acima são ⚙ e a equipe ajusta no painel.

Mais adiante, uma assinatura opcional de ferramentas (currículo para usar fora do app, relatório de ganhos, cursos), sem mexer na ordem das listas. Ela só entra depois do parecer de um advogado, porque a Justiça do Trabalho tem decisões diferentes sobre cobrar de quem procura trabalho.

### Ordem para crescer

1. **Começar pela taxa.** Ela só é cobrada quando há resultado, então é fácil para a empresa aceitar.
2. **Ligar a vaga urgente** quando houver profissionais suficientes na região para responder rápido.
3. **Criar uma taxa mínima por turno**, para os turnos pequenos também cobrirem o custo do Pix e do atendimento.
4. **Oferecer plano mensal a redes** com várias lojas: taxa menor em troca de volume fixo.
5. **Lançar a assinatura por último**, quando houver bastante gente usando.

### Conta de exemplo

Turno com total médio de R$ 180,00, taxa de 12% e uma em cada dez vagas urgente por um dia, metade em cada plano:

| Turnos por mês | Taxas | Urgentes | Receita do Vrau |
|---|---|---|---|
| 100 | R$ 2.160,00 | R$ 274,00 | R$ 2.434,00 |
| 500 | R$ 10.800,00 | R$ 1.370,00 | R$ 12.170,00 |
| 2.000 | R$ 43.200,00 | R$ 5.480,00 | R$ 48.680,00 |

É uma simulação, não uma previsão. Ainda faltam impostos, Pix, atendimento e divulgação.

A tabela não conta o Pro. Com 500 turnos por mês, se 150 forem feitos por profissionais Pro, a taxa menor custa R$ 540,00. O adicional de R$ 6,00 cobre essa diferença quando pelo menos 90 desses turnos são em vaga só Pro.

## Lógica

Todas as regras ficam no banco. O app e o site só mostram o resultado, então mudar a tela não muda a regra. Os valores marcados com ⚙ são ajustáveis na configuração.

| Assunto | Regra |
|---|---|
| Taxa ⚙ | 12% do total que a empresa define, 10% para quem é Pro. A vaga já mostra o valor sem ela |
| Selo Pro ⚙ | 5 turnos, nota 4,7, sem falta nem problema confirmado em 60 dias |
| Vaga só Pro ⚙ | Adicional de R$ 6,00 por pessoa, só quando há pagamento |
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

<p align="center"><img src="docs/diagramas/estrutura.png" alt="Estrutura: app, site e rotina chamam as funções SQL, que guardam os dados no Postgres" width="640"></p>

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
| `pro@vrau.local` | Carla Mendes, que já é Pro | http://localhost:8787/app |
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
- [ ] Vaga urgente: topo da lista e selo
- [ ] Assinatura de ferramentas, depois do parecer jurídico
- [ ] Publicação na Play Store

O passo a passo está em [`O QUE FAZER.md`](O%20QUE%20FAZER.md) e [`docs/PUBLICAR.md`](docs/PUBLICAR.md). O guia técnico está em [`docs/PARA-DESENVOLVER.md`](docs/PARA-DESENVOLVER.md).

## Autoria

Ideia e projeto de Eduardo Antonio Braga Junior. Todos os direitos reservados, 2026.

Ilustrações: Microsoft Fluent Emoji 3D (licença MIT). Ícones: Lucide (ISC). Letra: Figtree (OFL).
